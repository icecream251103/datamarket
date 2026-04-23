# PPP Financial Data Marketplace — Hyperledger Fabric
### Tài liệu thiết kế kỹ thuật & kế hoạch triển khai (Khóa luận tốt nghiệp)

> **Assumption** (ghi rõ): Team = 1 người; Thời gian = 4 tuần; Môi trường = WSL2 Ubuntu 22.04 + Docker; Demo level = end-to-end + Caliper benchmark (nếu tuần 4 còn thời gian).

---

## MỤC LỤC

1. [Scope & Non-scope](#1-scope--non-scope)
2. [Kiến trúc tổng thể](#2-kiến-trúc-tổng-thể)
3. [Thiết kế dữ liệu](#3-thiết-kế-dữ-liệu)
4. [Thiết kế Chaincode (Go)](#4-thiết-kế-chaincode-go)
5. [Thiết kế API (Next.js)](#5-thiết-kế-api-nextjs)
6. [Kế hoạch triển khai theo tuần](#6-kế-hoạch-triển-khai-theo-tuần)
7. [Kịch bản demo](#7-kịch-bản-demo)
8. [Kế hoạch benchmark Caliper](#8-kế-hoạch-benchmark-caliper)
9. [Cấu trúc repo & lệnh chạy](#9-cấu-trúc-repo--lệnh-chạy)
10. [Câu hỏi hội đồng & câu trả lời](#10-câu-hỏi-hội-đồng--câu-trả-lời)

---

## 1) Scope & Non-scope

### ✅ TRONG PHẠM VI (Scope)

| # | Hạng mục | Mô tả |
|---|----------|-------|
| 1 | Fabric Network 3-org | Org1=Regulator, Org2=Provider, Org3=Buyer; 1 channel `pppchannel`; CouchDB |
| 2 | Chaincode Go | CreateDataset, ApproveDataset, RejectDataset, QueryAvailable, BuyDataset, GetHistory |
| 3 | Phân quyền MSP | Enforce by MSPID trong chaincode (Org1MSP/Org2MSP/Org3MSP) |
| 4 | Mock payment | `paymentStatus = PAID` cập nhật ngay khi BuyDataset thành công |
| 5 | Off-chain storage | Local file hoặc MinIO; on-chain chỉ lưu `fileHash` (SHA-256) |
| 6 | Frontend Next.js | 3 trang: Marketplace, Provider Dashboard, Regulator Panel |
| 7 | Audit log | `GetHistory(key)` trả về toàn bộ lịch sử thay đổi theo datasetID/orderID |
| 8 | Demo end-to-end | 4-step flow chạy hoàn chỉnh trên local Docker |
| 9 | Benchmark Caliper | Workload BuyDataset + QueryAvailable; đo TPS/latency |

### ❌ NGOÀI PHẠM VI (Non-scope)

| # | Hạng mục | Lý do loại trừ |
|---|----------|----------------|
| 1 | Crypto payment thật | Vượt scope khóa luận; rủi ro kỹ thuật cao |
| 2 | Tokenomics / token ERC-20 | Không thuộc Hyperledger Fabric paradigm |
| 3 | Multi-channel | Tăng độ phức tạp không cần thiết cho demo |
| 4 | Private Data Collection (PDC) | Optional; đề xuất nếu hội đồng hỏi về privacy | 
| 5 | Production TLS cert | Test-cert của test-network là đủ cho demo |
| 6 | RBAC phức tạp trong CA | Mock login bằng admin identity là đủ |
| 7 | File encryption | Đề cập trong tương lai; demo upload plaintext là đủ |
| 8 | High Availability / multi-peer | 1 peer/org là đủ cho luận văn |

---

## 2) Kiến trúc tổng thể

### 2.1 Component Diagram

```mermaid
graph TB
    subgraph CLIENT["Client Layer (Browser)"]
        MP["Marketplace UI\n(Buyer — Org3)"]
        PD["Provider Dashboard\n(Provider — Org2)"]
        RP["Regulator Panel\n(Regulator — Org1)"]
    end

    subgraph APP["Application Layer (Next.js :3000)"]
        API["API Routes\n/api/datasets/*\n/api/orders/*\n/api/audit/*"]
        WALLET["Wallet / Identity\nOrg1Admin | Org2Admin | Org3Admin"]
        GW["Fabric Gateway Client\n(@hyperledger/fabric-gateway)"]
    end

    subgraph FABRIC["Hyperledger Fabric Network (Docker)"]
        subgraph CHANNEL["pppchannel"]
            CC["Chaincode: marketplace\n(Go)"]
            subgraph ORG1["Org1 — Regulator"]
                P1["peer0.org1"]
                CA1["CA org1"]
                CDB1["CouchDB\norg1"]
            end
            subgraph ORG2["Org2 — Provider"]
                P2["peer0.org2"]
                CA2["CA org2"]
                CDB2["CouchDB\norg2"]
            end
            subgraph ORG3["Org3 — Buyer"]
                P3["peer0.org3"]
                CA3["CA org3"]
                CDB3["CouchDB\norg3"]
            end
            OS1["Ordering Service\n(RAFT — 1 node)"]
        end
    end

    subgraph OFFCHAIN["Off-chain Storage"]
        FS["Local FS / MinIO\n/offchain-data/"]
    end

    MP --> API
    PD --> API
    RP --> API
    API --> WALLET
    API --> GW
    GW --> P1
    GW --> P2
    GW --> P3
    P1 & P2 & P3 --> CC
    P1 --> CDB1
    P2 --> CDB2
    P3 --> CDB3
    P1 & P2 & P3 --> OS1
    PD -.->|"upload file"| FS
    MP -.->|"download file\n(if accessGranted)"| FS
```

### 2.2 Sequence Diagram — 4 bước demo

```mermaid
sequenceDiagram
    autonumber
    actor P as Provider (Org2)
    actor R as Regulator (Org1)
    actor B as Buyer (Org3)
    participant API as Next.js API
    participant GW as Fabric Gateway
    participant CC as Chaincode (Go)
    participant CDB as CouchDB
    participant FS as Off-chain Storage

    rect rgb(230, 245, 255)
        Note over P,FS: BƯỚC 1 — Provider đăng dataset
        P->>FS: POST /api/upload → lưu file
        FS-->>P: fileHash = sha256(file)
        P->>API: POST /api/datasets/create {datasetID, category, price, fileHash, ...}
        API->>GW: submitTransaction("CreateDataset", args)
        GW->>CC: invoke CreateDataset (Org2MSP)
        CC->>CC: Check MSP == Org2MSP ✓
        CC->>CDB: PutState(datasetID, {status:"PENDING_APPROVAL"})
        CC-->>GW: emit DatasetCreated event
        GW-->>API: txID
        API-->>P: {datasetID, status:"PENDING_APPROVAL", txID}
    end

    rect rgb(255, 245, 230)
        Note over P,FS: BƯỚC 2 — Regulator duyệt
        R->>API: POST /api/datasets/approve {datasetID}
        API->>GW: submitTransaction("ApproveDataset", args)
        GW->>CC: invoke ApproveDataset (Org1MSP)
        CC->>CC: Check MSP == Org1MSP ✓
        CC->>CC: Check current status == PENDING_APPROVAL ✓
        CC->>CDB: PutState(datasetID, {status:"AVAILABLE"})
        CC-->>GW: emit DatasetApproved event
        GW-->>API: txID
        API-->>R: {datasetID, status:"AVAILABLE", txID}
    end

    rect rgb(230, 255, 230)
        Note over P,FS: BƯỚC 3 — Buyer mua dataset
        B->>API: GET /api/datasets/list?category=credit_score
        API->>GW: evaluateTransaction("QueryDatasetsAvailable", args)
        GW->>CC: query (CouchDB rich query)
        CC->>CDB: SELECT WHERE status=="AVAILABLE" AND category==X
        CDB-->>CC: [dataset list]
        CC-->>GW: JSON array
        GW-->>API: datasets
        API-->>B: [{datasetID, price, category, ...}]

        B->>API: POST /api/orders/buy {orderID, datasetID}
        API->>GW: submitTransaction("BuyDataset", args)
        GW->>CC: invoke BuyDataset (Org3MSP)
        CC->>CC: Check MSP == Org3MSP ✓
        CC->>CC: Check dataset status == AVAILABLE ✓
        CC->>CDB: PutState(orderID, {paymentStatus:"PAID", accessGranted:true})
        CC-->>GW: emit OrderCreated event
        GW-->>API: txID
        API-->>B: {orderID, accessGranted:true, txID}
    end

    rect rgb(245, 230, 255)
        Note over P,FS: BƯỚC 4 — Buyer tải file
        B->>API: GET /api/orders/mine
        API->>GW: evaluateTransaction("GetOrdersByBuyer", buyerID)
        GW->>CC: query
        CC->>CDB: SELECT WHERE buyer==buyerID
        CDB-->>CC: orders
        CC-->>API: [{orderID, accessGranted:true, datasetID}]
        API-->>B: orders list

        B->>API: GET /api/datasets/download?datasetID=FIN001
        API->>API: Verify accessGranted==true in order
        API->>FS: stream file
        FS-->>B: file download
    end
```

---

## 3) Thiết kế dữ liệu

### 3.1 Dataset Schema (World State — CouchDB)

```json
{
  "_id": "DATASET_FIN001",
  "docType": "dataset",
  "datasetID": "FIN001",
  "name": "Dữ liệu điểm tín dụng Q1-2026",
  "owner": "Org2MSP",
  "ownerName": "VietFinance Ltd",
  "category": "credit_score",
  "description": "Bộ dữ liệu điểm tín dụng 10.000 hồ sơ, ẩn danh hóa",
  "price": 10000,
  "currency": "VND",
  "fileHash": "sha256:a3f2c1b4...",
  "fileSize": 2048576,
  "fileType": "csv",
  "offchainPath": "FIN001.csv",
  "status": "PENDING_APPROVAL",
  "rejectReason": "",
  "createdAt": "2026-03-02T00:00:00Z",
  "updatedAt": "2026-03-02T00:00:00Z",
  "approvedBy": "",
  "approvedAt": ""
}
```

**Máy trạng thái Dataset:**

```mermaid
stateDiagram-v2
    [*] --> PENDING_APPROVAL : CreateDataset (Org2)
    PENDING_APPROVAL --> AVAILABLE : ApproveDataset (Org1)
    PENDING_APPROVAL --> REJECTED : RejectDataset (Org1)
    REJECTED --> [*]
    AVAILABLE --> [*]
```

| Trạng thái | Ý nghĩa | Transition |
|------------|---------|------------|
| `PENDING_APPROVAL` | Vừa được Provider đăng, chờ Regulator xét | → AVAILABLE hoặc REJECTED |
| `AVAILABLE` | Đã được duyệt, xuất hiện trên Marketplace | Terminal state |
| `REJECTED` | Bị từ chối bởi Regulator | Terminal state |

### 3.2 Order Schema (World State — CouchDB)

```json
{
  "_id": "ORDER_ORD001",
  "docType": "order",
  "orderID": "ORD001",
  "buyer": "Org3MSP",
  "buyerName": "DataCorp Buyer",
  "datasetID": "FIN001",
  "price": 10000,
  "currency": "VND",
  "paymentStatus": "PAID",
  "paymentRef": "MOCK-PAY-20260302-001",
  "accessGranted": true,
  "createdAt": "2026-03-02T00:10:00Z",
  "updatedAt": "2026-03-02T00:10:00Z"
}
```

**Máy trạng thái Order:**

```mermaid
stateDiagram-v2
    [*] --> PAID : BuyDataset (Org3) — mock payment
    PAID --> [*] : accessGranted = true (cùng tx)
```

> **Assumption:** Vì demo mock payment, Order được tạo với `paymentStatus=PAID` và `accessGranted=true` trong cùng 1 transaction `BuyDataset`. Không có trạng thái PENDING_PAYMENT.

### 3.3 CouchDB Indexes (bắt buộc cho rich query)

Tạo file index trong chaincode package, Fabric sẽ tự deploy vào CouchDB:

**File: `chaincode/marketplace/META-INF/statedb/couchdb/indexes/indexStatus.json`**
```json
{
  "index": {
    "fields": ["docType", "status"]
  },
  "ddoc": "indexStatusDoc",
  "name": "indexStatus",
  "type": "json"
}
```

**File: `chaincode/marketplace/META-INF/statedb/couchdb/indexes/indexCategoryStatus.json`**
```json
{
  "index": {
    "fields": ["docType", "category", "status", "price"]
  },
  "ddoc": "indexCategoryStatusDoc",
  "name": "indexCategoryStatus",
  "type": "json"
}
```

**File: `chaincode/marketplace/META-INF/statedb/couchdb/indexes/indexBuyer.json`**
```json
{
  "index": {
    "fields": ["docType", "buyer"]
  },
  "ddoc": "indexBuyerDoc",
  "name": "indexBuyer",
  "type": "json"
}
```

### 3.4 Các CouchDB Rich Query sử dụng

| Query | Selector |
|-------|----------|
| Danh sách dataset AVAILABLE | `{"selector":{"docType":"dataset","status":"AVAILABLE"}}` |
| Lọc theo category + status | `{"selector":{"docType":"dataset","status":"AVAILABLE","category":"credit_score"}}` |
| Lọc price range | `{"selector":{"docType":"dataset","status":"AVAILABLE","price":{"$gte":5000,"$lte":20000}}}` |
| Dataset chờ duyệt | `{"selector":{"docType":"dataset","status":"PENDING_APPROVAL"}}` |
| Orders của buyer | `{"selector":{"docType":"order","buyer":"Org3MSP"}}` |

---

## 4) Thiết kế Chaincode (Go)

### 4.1 Danh sách Functions

| # | Function | Caller (MSP) | Invoke/Query | Mô tả |
|---|----------|-------------|--------------|-------|
| 1 | `CreateDataset` | Org2MSP | Invoke | Provider đăng dataset mới |
| 2 | `ApproveDataset` | Org1MSP | Invoke | Regulator duyệt → AVAILABLE |
| 3 | `RejectDataset` | Org1MSP | Invoke | Regulator từ chối → REJECTED |
| 4 | `GetDataset` | Any | Query | Lấy 1 dataset theo ID |
| 5 | `QueryDatasetsAvailable` | Any | Query | List AVAILABLE (rich query, filter) |
| 6 | `QueryPendingDatasets` | Org1MSP | Query | List PENDING_APPROVAL cho Regulator |
| 7 | `QueryDatasetsByOwner` | Org2MSP | Query | Datasets của Provider hiện tại |
| 8 | `BuyDataset` | Org3MSP | Invoke | Buyer tạo Order, mock payment |
| 9 | `GetOrder` | Any | Query | Lấy Order theo orderID |
| 10 | `GetOrdersByBuyer` | Org3MSP | Query | Danh sách Orders của Buyer |
| 11 | `GetHistory` | Org1MSP | Query | Audit: lịch sử thay đổi theo key |
| 12 | `InitLedger` | Org2MSP/Org1MSP | Invoke | Seed data khởi tạo (tùy chọn, cho demo) |

### 4.2 Phác thảo code Go (chi tiết các functions quan trọng)

```go
// chaincode/marketplace/marketplace.go

package main

import (
    "encoding/json"
    "fmt"
    "time"

    "github.com/hyperledger/fabric-contract-api-go/contractapi"
)

// ============================================================
// STRUCTS
// ============================================================

type Dataset struct {
    DocType      string `json:"docType"`
    DatasetID    string `json:"datasetID"`
    Name         string `json:"name"`
    Owner        string `json:"owner"`
    OwnerName    string `json:"ownerName"`
    Category     string `json:"category"`
    Description  string `json:"description"`
    Price        int    `json:"price"`
    Currency     string `json:"currency"`
    FileHash     string `json:"fileHash"`
    FileSize     int64  `json:"fileSize"`
    FileType     string `json:"fileType"`
    OffchainPath string `json:"offchainPath"`
    Status       string `json:"status"` // PENDING_APPROVAL | AVAILABLE | REJECTED
    RejectReason string `json:"rejectReason"`
    CreatedAt    string `json:"createdAt"`
    UpdatedAt    string `json:"updatedAt"`
    ApprovedBy   string `json:"approvedBy"`
    ApprovedAt   string `json:"approvedAt"`
}

type Order struct {
    DocType       string `json:"docType"`
    OrderID       string `json:"orderID"`
    Buyer         string `json:"buyer"`
    BuyerName     string `json:"buyerName"`
    DatasetID     string `json:"datasetID"`
    Price         int    `json:"price"`
    Currency      string `json:"currency"`
    PaymentStatus string `json:"paymentStatus"` // PAID
    PaymentRef    string `json:"paymentRef"`
    AccessGranted bool   `json:"accessGranted"`
    CreatedAt     string `json:"createdAt"`
    UpdatedAt     string `json:"updatedAt"`
}

type SmartContract struct {
    contractapi.Contract
}

// ============================================================
// HELPER: Kiểm tra MSP ID
// ============================================================
func (s *SmartContract) getMSP(ctx contractapi.TransactionContextInterface) (string, error) {
    id, err := ctx.GetClientIdentity().GetMSPID()
    if err != nil {
        return "", fmt.Errorf("ERR_GET_MSP: không lấy được MSPID: %v", err)
    }
    return id, nil
}

func requireMSP(msp, required string) error {
    if msp != required {
        return fmt.Errorf("ERR_UNAUTHORIZED: yêu cầu %s, hiện tại là %s", required, msp)
    }
    return nil
}

// ============================================================
// 1. CreateDataset — chỉ Org2MSP
// ============================================================
func (s *SmartContract) CreateDataset(ctx contractapi.TransactionContextInterface,
    datasetID, name, category, description string,
    price int, fileHash, fileSize, fileType, offchainPath, ownerName string) error {

    msp, err := s.getMSP(ctx)
    if err != nil { return err }
    if err := requireMSP(msp, "Org2MSP"); err != nil { return err }

    // Trùng ID?
    existing, _ := ctx.GetStub().GetState("DATASET_" + datasetID)
    if existing != nil {
        return fmt.Errorf("ERR_DUPLICATE: Dataset %s đã tồn tại", datasetID)
    }

    now := time.Now().UTC().Format(time.RFC3339)
    dataset := Dataset{
        DocType:      "dataset",
        DatasetID:    datasetID,
        Name:         name,
        Owner:        msp,
        OwnerName:    ownerName,
        Category:     category,
        Description:  description,
        Price:        price,
        Currency:     "VND",
        FileHash:     fileHash,
        OffchainPath: offchainPath,
        Status:       "PENDING_APPROVAL",
        CreatedAt:    now,
        UpdatedAt:    now,
    }

    datasetBytes, _ := json.Marshal(dataset)
    if err := ctx.GetStub().PutState("DATASET_"+datasetID, datasetBytes); err != nil {
        return fmt.Errorf("ERR_PUT_STATE: %v", err)
    }

    // Phát Fabric event
    ctx.GetStub().SetEvent("DatasetCreated", datasetBytes)
    return nil
}

// ============================================================
// 2. ApproveDataset — chỉ Org1MSP
// ============================================================
func (s *SmartContract) ApproveDataset(ctx contractapi.TransactionContextInterface, datasetID string) error {
    msp, err := s.getMSP(ctx)
    if err != nil { return err }
    if err := requireMSP(msp, "Org1MSP"); err != nil { return err }

    dataset, err := s.fetchDataset(ctx, datasetID)
    if err != nil { return err }

    if dataset.Status != "PENDING_APPROVAL" {
        return fmt.Errorf("ERR_INVALID_STATE: Dataset %s đang ở trạng thái %s, không thể approve", datasetID, dataset.Status)
    }

    now := time.Now().UTC().Format(time.RFC3339)
    dataset.Status = "AVAILABLE"
    dataset.ApprovedBy = msp
    dataset.ApprovedAt = now
    dataset.UpdatedAt = now

    datasetBytes, _ := json.Marshal(dataset)
    ctx.GetStub().PutState("DATASET_"+datasetID, datasetBytes)
    ctx.GetStub().SetEvent("DatasetApproved", datasetBytes)
    return nil
}

// ============================================================
// 3. RejectDataset — chỉ Org1MSP
// ============================================================
func (s *SmartContract) RejectDataset(ctx contractapi.TransactionContextInterface, datasetID, reason string) error {
    msp, err := s.getMSP(ctx)
    if err != nil { return err }
    if err := requireMSP(msp, "Org1MSP"); err != nil { return err }

    dataset, err := s.fetchDataset(ctx, datasetID)
    if err != nil { return err }

    if dataset.Status != "PENDING_APPROVAL" {
        return fmt.Errorf("ERR_INVALID_STATE: chỉ reject được khi PENDING_APPROVAL")
    }

    now := time.Now().UTC().Format(time.RFC3339)
    dataset.Status = "REJECTED"
    dataset.RejectReason = reason
    dataset.UpdatedAt = now

    datasetBytes, _ := json.Marshal(dataset)
    ctx.GetStub().PutState("DATASET_"+datasetID, datasetBytes)
    ctx.GetStub().SetEvent("DatasetRejected", datasetBytes)
    return nil
}

// ============================================================
// 4. BuyDataset — chỉ Org3MSP
// ============================================================
func (s *SmartContract) BuyDataset(ctx contractapi.TransactionContextInterface,
    orderID, datasetID, buyerName string) error {

    msp, err := s.getMSP(ctx)
    if err != nil { return err }
    if err := requireMSP(msp, "Org3MSP"); err != nil { return err }

    // Kiểm tra dataset AVAILABLE
    dataset, err := s.fetchDataset(ctx, datasetID)
    if err != nil { return err }
    if dataset.Status != "AVAILABLE" {
        return fmt.Errorf("ERR_NOT_AVAILABLE: Dataset %s không ở trạng thái AVAILABLE", datasetID)
    }

    // Kiểm tra order trùng
    existing, _ := ctx.GetStub().GetState("ORDER_" + orderID)
    if existing != nil {
        return fmt.Errorf("ERR_DUPLICATE: Order %s đã tồn tại", orderID)
    }

    now := time.Now().UTC().Format(time.RFC3339)
    order := Order{
        DocType:       "order",
        OrderID:       orderID,
        Buyer:         msp,
        BuyerName:     buyerName,
        DatasetID:     datasetID,
        Price:         dataset.Price,
        Currency:      dataset.Currency,
        PaymentStatus: "PAID",
        PaymentRef:    "MOCK-PAY-" + now,
        AccessGranted: true,
        CreatedAt:     now,
        UpdatedAt:     now,
    }

    orderBytes, _ := json.Marshal(order)
    ctx.GetStub().PutState("ORDER_"+orderID, orderBytes)
    ctx.GetStub().SetEvent("OrderCreated", orderBytes)
    return nil
}

// ============================================================
// 5. QueryDatasetsAvailable — Any (CouchDB rich query)
// ============================================================
func (s *SmartContract) QueryDatasetsAvailable(ctx contractapi.TransactionContextInterface,
    category, minPrice, maxPrice string) ([]*Dataset, error) {

    var queryStr string
    if category != "" {
        queryStr = fmt.Sprintf(
            `{"selector":{"docType":"dataset","status":"AVAILABLE","category":"%s"},"use_index":["indexCategoryStatusDoc","indexCategoryStatus"]}`,
            category)
    } else {
        queryStr = `{"selector":{"docType":"dataset","status":"AVAILABLE"},"use_index":["indexStatusDoc","indexStatus"]}`
    }

    resultsIterator, err := ctx.GetStub().GetQueryResult(queryStr)
    if err != nil {
        return nil, fmt.Errorf("ERR_QUERY: %v", err)
    }
    defer resultsIterator.Close()

    var datasets []*Dataset
    for resultsIterator.HasNext() {
        queryResponse, err := resultsIterator.Next()
        if err != nil { return nil, err }
        var dataset Dataset
        json.Unmarshal(queryResponse.Value, &dataset)
        datasets = append(datasets, &dataset)
    }
    return datasets, nil
}

// ============================================================
// 6. GetHistory — chỉ Org1MSP (Audit)
// ============================================================
func (s *SmartContract) GetHistory(ctx contractapi.TransactionContextInterface, key string) (string, error) {
    msp, err := s.getMSP(ctx)
    if err != nil { return "", err }
    if err := requireMSP(msp, "Org1MSP"); err != nil { return "", err }

    resultsIterator, err := ctx.GetStub().GetHistoryForKey(key)
    if err != nil { return "", err }
    defer resultsIterator.Close()

    type HistoryRecord struct {
        TxID      string          `json:"txID"`
        Timestamp string          `json:"timestamp"`
        IsDelete  bool            `json:"isDelete"`
        Value     json.RawMessage `json:"value"`
    }

    var records []HistoryRecord
    for resultsIterator.HasNext() {
        modification, err := resultsIterator.Next()
        if err != nil { return "", err }
        records = append(records, HistoryRecord{
            TxID:      modification.TxId,
            Timestamp: modification.Timestamp.AsTime().Format(time.RFC3339),
            IsDelete:  modification.IsDelete,
            Value:     json.RawMessage(modification.Value),
        })
    }
    result, _ := json.Marshal(records)
    return string(result), nil
}

// ============================================================
// HELPER: fetchDataset
// ============================================================
func (s *SmartContract) fetchDataset(ctx contractapi.TransactionContextInterface, datasetID string) (*Dataset, error) {
    b, err := ctx.GetStub().GetState("DATASET_" + datasetID)
    if err != nil { return nil, fmt.Errorf("ERR_GET_STATE: %v", err) }
    if b == nil { return nil, fmt.Errorf("ERR_NOT_FOUND: Dataset %s không tồn tại", datasetID) }
    var d Dataset
    json.Unmarshal(b, &d)
    return &d, nil
}
```

### 4.3 Quy tắc phân quyền theo MSPID

| Function | Org1MSP (Regulator) | Org2MSP (Provider) | Org3MSP (Buyer) |
|----------|--------------------|--------------------|-----------------|
| CreateDataset | ❌ | ✅ | ❌ |
| ApproveDataset | ✅ | ❌ | ❌ |
| RejectDataset | ✅ | ❌ | ❌ |
| QueryPendingDatasets | ✅ | ❌ | ❌ |
| QueryDatasetsByOwner | ❌ | ✅ | ❌ |
| QueryDatasetsAvailable | ✅ | ✅ | ✅ |
| BuyDataset | ❌ | ❌ | ✅ |
| GetOrder | ✅ | ✅ | ✅ (chỉ own) |
| GetOrdersByBuyer | ❌ | ❌ | ✅ |
| GetHistory | ✅ | ❌ | ❌ |
| InitLedger | ✅ | ✅ | ❌ |

### 4.4 Endorsement Policy — Khuyến nghị

```
# Policy đề xuất cho chaincode deployment:
# Signature Policy: MAJORITY (đủ 2/3 org endorse)
# Hoặc cụ thể hơn cho governance:

# Với CreateDataset, BuyDataset (ít nhạy cảm hơn):
OutOf(1, 'Org2MSP.peer', 'Org3MSP.peer')

# Với ApproveDataset, RejectDataset (nhạy cảm — cần traceability):
AND('Org1MSP.peer', 'Org2MSP.peer')
# Lý do: Regulator phê duyệt phải được cả Provider xác nhận
# → thể hiện đúng PPP principle (state không thể đơn phương thay đổi)
```

**Lý do chọn AND(Org1, Org2) cho Approve/Reject:**
- Demo được cơ chế "không một bên nào tự thay đổi trạng thái dataset"
- Phù hợp PPP: bên tư nhân (Provider) phải endorse quyết định của Nhà nước (Regulator)
- Hội đồng thấy rõ ứng dụng blockchain governance

### 4.5 Error Codes

| Code | Ý nghĩa |
|------|---------|
| `ERR_UNAUTHORIZED` | Sai MSP, không có quyền |
| `ERR_NOT_FOUND` | Key không tồn tại trong state |
| `ERR_DUPLICATE` | ID đã tồn tại |
| `ERR_INVALID_STATE` | Chuyển trạng thái không hợp lệ |
| `ERR_GET_MSP` | Không lấy được MSPID |
| `ERR_GET_STATE` | Lỗi đọc state |
| `ERR_PUT_STATE` | Lỗi ghi state |
| `ERR_QUERY` | Lỗi CouchDB query |

### 4.6 Fabric Events phát ra

| Event Name | Payload | Mục đích UI |
|------------|---------|-------------|
| `DatasetCreated` | Dataset JSON | Provider Dashboard refresh |
| `DatasetApproved` | Dataset JSON | Marketplace realtime update |
| `DatasetRejected` | Dataset JSON | Provider thấy bị reject |
| `OrderCreated` | Order JSON | Buyer confirmation |

> Fabric Gateway hỗ trợ `contract.RegisterChaincodeEvent()` để listen event realtime từ Next.js backend.

---

## 5) Thiết kế API (Next.js)

### 5.1 Danh sách Endpoints

#### Datasets

| Method | Endpoint | MSP | Chaincode Function | Mô tả |
|--------|----------|-----|--------------------|-------|
| POST | `/api/datasets/create` | Org2MSP | CreateDataset | Provider đăng dataset |
| POST | `/api/datasets/approve` | Org1MSP | ApproveDataset | Regulator duyệt |
| POST | `/api/datasets/reject` | Org1MSP | RejectDataset | Regulator từ chối |
| GET | `/api/datasets/list` | Any | QueryDatasetsAvailable | Marketplace listing |
| GET | `/api/datasets/pending` | Org1MSP | QueryPendingDatasets | Regulator panel |
| GET | `/api/datasets/mine` | Org2MSP | QueryDatasetsByOwner | Provider dashboard |
| GET | `/api/datasets/[id]` | Any | GetDataset | Chi tiết 1 dataset |

#### Orders

| Method | Endpoint | MSP | Chaincode Function | Mô tả |
|--------|----------|-----|--------------------|-------|
| POST | `/api/orders/buy` | Org3MSP | BuyDataset | Buyer mua |
| GET | `/api/orders/mine` | Org3MSP | GetOrdersByBuyer | Buyer xem orders |
| GET | `/api/orders/[id]` | Any | GetOrder | Chi tiết order |
| GET | `/api/datasets/download` | Org3MSP | (verify order) | Download file off-chain |

#### Audit

| Method | Endpoint | MSP | Chaincode Function | Mô tả |
|--------|----------|-----|--------------------|-------|
| GET | `/api/audit/history` | Org1MSP | GetHistory | History của key |

### 5.2 Request/Response Mẫu

#### POST `/api/datasets/create`
```json
// Request Body
{
  "datasetID": "FIN001",
  "name": "Dữ liệu điểm tín dụng Q1-2026",
  "category": "credit_score",
  "description": "10.000 hồ sơ ẩn danh",
  "price": 10000,
  "fileHash": "sha256:a3f2c1b4d5e6...",
  "fileSize": 2048576,
  "fileType": "csv",
  "offchainPath": "FIN001.csv",
  "ownerName": "VietFinance Ltd"
}

// Response 201
{
  "success": true,
  "txID": "abc123def...",
  "datasetID": "FIN001",
  "status": "PENDING_APPROVAL"
}
```

#### POST `/api/datasets/approve`
```json
// Request Body
{ "datasetID": "FIN001" }

// Response 200
{
  "success": true,
  "txID": "xyz789...",
  "datasetID": "FIN001",
  "status": "AVAILABLE"
}
```

#### GET `/api/datasets/list?category=credit_score&minPrice=5000&maxPrice=20000`
```json
// Response 200
{
  "datasets": [
    {
      "datasetID": "FIN001",
      "name": "Dữ liệu điểm tín dụng Q1-2026",
      "category": "credit_score",
      "price": 10000,
      "currency": "VND",
      "ownerName": "VietFinance Ltd",
      "fileType": "csv",
      "fileSize": 2048576,
      "status": "AVAILABLE",
      "approvedAt": "2026-03-02T01:00:00Z"
    }
  ],
  "total": 1
}
```

#### POST `/api/orders/buy`
```json
// Request Body
{
  "orderID": "ORD001",
  "datasetID": "FIN001",
  "buyerName": "DataCorp Buyer"
}

// Response 201
{
  "success": true,
  "txID": "qrs456...",
  "orderID": "ORD001",
  "datasetID": "FIN001",
  "paymentStatus": "PAID",
  "accessGranted": true
}
```

#### GET `/api/audit/history?key=DATASET_FIN001`
```json
// Response 200
{
  "key": "DATASET_FIN001",
  "history": [
    {
      "txID": "abc123...",
      "timestamp": "2026-03-02T00:00:00Z",
      "isDelete": false,
      "value": { "status": "PENDING_APPROVAL", "...": "..." }
    },
    {
      "txID": "xyz789...",
      "timestamp": "2026-03-02T01:00:00Z",
      "isDelete": false,
      "value": { "status": "AVAILABLE", "approvedBy": "Org1MSP", "...": "..." }
    }
  ]
}
```

### 5.3 Mock Login theo Role (Identity)

```typescript
// app/src/lib/fabric/connect.ts

import * as grpc from '@grpc/grpc-js';
import { connect, Identity, Signer, signers } from '@hyperledger/fabric-gateway';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

// Assumption: Dùng admin identity từ test-network crypto materials
const CRYPTO_BASE = process.env.CRYPTO_BASE || '../fabric/fabric-samples/test-network/organizations';

const ROLE_CONFIG = {
  regulator: {
    mspId: 'Org1MSP',
    certPath: `${CRYPTO_BASE}/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp/signcerts/cert.pem`,
    keyPath: `${CRYPTO_BASE}/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp/keystore/`,
    peerEndpoint: 'localhost:7051',
    tlsCertPath: `${CRYPTO_BASE}/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt`,
  },
  provider: {
    mspId: 'Org2MSP',
    certPath: `${CRYPTO_BASE}/peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp/signcerts/cert.pem`,
    keyPath: `${CRYPTO_BASE}/peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp/keystore/`,
    peerEndpoint: 'localhost:9051',
    tlsCertPath: `${CRYPTO_BASE}/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt`,
  },
  buyer: {
    mspId: 'Org3MSP',
    certPath: `${CRYPTO_BASE}/peerOrganizations/org3.example.com/users/Admin@org3.example.com/msp/signcerts/cert.pem`,
    keyPath: `${CRYPTO_BASE}/peerOrganizations/org3.example.com/users/Admin@org3.example.com/msp/keystore/`,
    peerEndpoint: 'localhost:11051',
    tlsCertPath: `${CRYPTO_BASE}/peerOrganizations/org3.example.com/peers/peer0.org3.example.com/tls/ca.crt`,
  },
};

export type Role = 'regulator' | 'provider' | 'buyer';

export async function getFabricGateway(role: Role) {
  const config = ROLE_CONFIG[role];

  const tlsCredentials = grpc.credentials.createSsl(
    fs.readFileSync(config.tlsCertPath)
  );
  const client = new grpc.Client(config.peerEndpoint, tlsCredentials);

  const certPem = fs.readFileSync(config.certPath).toString();
  const keyFiles = fs.readdirSync(config.keyPath);
  const keyPem = fs.readFileSync(path.join(config.keyPath, keyFiles[0])).toString();

  const identity: Identity = { mspId: config.mspId, credentials: Buffer.from(certPem) };
  const privateKey = crypto.createPrivateKey(keyPem);
  const signer: Signer = signers.newPrivateKeySigner(privateKey);

  const gateway = connect({ client, identity, signer });
  const network = gateway.getNetwork(process.env.FABRIC_CHANNEL || 'pppchannel');
  const contract = network.getContract(process.env.FABRIC_CHAINCODE || 'marketplace');

  return { gateway, contract };
}
```

> **Cách dùng trong API route:**
```typescript
// app/src/pages/api/datasets/approve.ts
import { getFabricGateway } from '@/lib/fabric/connect';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { datasetID } = req.body;
  // Role được set qua cookie/header (mock login)
  const role = req.cookies.role || 'regulator';

  const { gateway, contract } = await getFabricGateway(role as any);
  try {
    const result = await contract.submitTransaction('ApproveDataset', datasetID);
    return res.status(200).json({ success: true, txID: Buffer.from(result).toString() });
  } finally {
    gateway.close();
  }
}
```

---

## 6) Kế hoạch triển khai theo tuần

### Week 1 — Foundation (Ngày 1–7)

| Task | Mô tả | DoD (Definition of Done) | Rủi ro | Giảm rủi ro |
|------|-------|--------------------------|--------|-------------|
| W1-T1 | Setup môi trường: WSL2, Docker, Go, Node | Docker `hello-world` chạy được | WSL2 networking phức tạp | Dùng Ubuntu native nếu cần |
| W1-T2 | Dựng Fabric test-network 2-org + channel `pppchannel` + CouchDB | `./network.sh up` OK, query peer thành công | Port conflict | Kiểm tra trước với `netstat` |
| W1-T3 | Thêm Org3 vào network | Org3 join channel thành công | Script addOrg3 version mismatch | Dùng đúng version fabric-samples |
| W1-T4 | Viết + unit test chaincode Go (mock) | `go test ./...` pass; tất cả functions trả đúng lỗi MSP | | |
| W1-T5 | Deploy chaincode lên network | `peer chaincode invoke` CreateDataset thành công | Endorsement policy conflict | Bắt đầu với policy `OR(Org1MSP, Org2MSP, Org3MSP)` |
| W1-T6 | Tạo CouchDB indexes | Query `QueryDatasetsAvailable` trả kết quả đúng | Index không build | Verify qua Fauxton UI |

**Deliverable cuối tuần 1:** Chaincode chạy được 4-step flow từ terminal (không cần UI).

### Week 2 — API & Off-chain (Ngày 8–14)

| Task | Mô tả | DoD | Rủi ro | Giảm rủi ro |
|------|-------|-----|--------|-------------|
| W2-T1 | Setup Next.js project + Fabric Gateway SDK | `npm run dev` khởi động, kết nối gateway OK | SDK version incompatible | Kiểm tra compatibility matrix Fabric 2.5 + Gateway SDK |
| W2-T2 | Implement `/api/datasets/*` (create, approve, reject, list, pending) | Postman test tất cả 5 endpoint pass | | |
| W2-T3 | Implement `/api/orders/*` (buy, mine) | BuyDataset tạo order thành công | | |
| W2-T4 | Implement `/api/audit/history` | GetHistory trả đúng lịch sử | | |
| W2-T5 | Off-chain: upload/download file (local FS hoặc MinIO) | File upload, hash tính đúng SHA-256, download trả file | | |
| W2-T6 | Mock login (role switcher) | Chuyển role regulator/provider/buyer, mỗi role dùng đúng identity | | |

**Deliverable cuối tuần 2:** Tất cả API routes hoạt động, test được bằng Postman/Thunder Client.

### Week 3 — Frontend & Integration (Ngày 15–21)

| Task | Mô tả | DoD | Rủi ro | Giảm rủi ro |
|------|-------|-----|--------|-------------|
| W3-T1 | Marketplace UI (Buyer): list dataset, filter, Buy button | Buyer thấy dataset AVAILABLE, bấm Buy → order tạo | | |
| W3-T2 | Provider Dashboard: create dataset form, status tracker | Provider submit form → thấy PENDING → sau approve thấy AVAILABLE | | |
| W3-T3 | Regulator Panel: pending list, Approve/Reject actions | Regulator approve → dataset biến khỏi pending list | | |
| W3-T4 | Audit view (Regulator): history timeline | Hiển thị lịch sử thay đổi theo txID, timestamp | | |
| W3-T5 | My Orders (Buyer): access granted, download button | Buyer thấy `accessGranted=true` + download được file | | |
| W3-T6 | End-to-end integration test | Chạy 4-step demo flow hoàn chỉnh không lỗi | UI/API integration bugs | Dành nửa ngày debug |

**Deliverable cuối tuần 3:** Demo end-to-end chạy được, UI đủ 3 màn hình.

### Week 4 — Polish, Benchmark & Report (Ngày 22–28)

| Task | Mô tả | DoD | Rủi ro | Giảm rủi ro |
|------|-------|-----|--------|-------------|
| W4-T1 | Viết báo cáo khóa luận (chương Implementation) | 80% draft xong | | |
| W4-T2 | Setup Caliper + workloads | Caliper kết nối network, workload BuyDataset chạy | Caliper config phức tạp | Dùng Caliper v0.5 + existing network binding |
| W4-T3 | Chạy benchmark 3 workloads | Có số liệu TPS + latency P95 | Benchmark crash network | Chạy trên snapshot, không network chính |
| W4-T4 | Vẽ biểu đồ benchmark cho slide | Biểu đồ bar + line chart rõ ràng | | |
| W4-T5 | Demo rehearsal (3 lần) | Chạy 5-7 phút không lỗi | Network timeout | Backup: video recording |
| W4-T6 | Checklist trước demo | Tất cả items trong §7.2 checked | | |
| W4-T7 | Chuẩn bị Q&A (xem §10) | Thuộc câu trả lời 15 câu hội đồng | | |

**Deliverable cuối tuần 4:** Demo video + slide + báo cáo draft + số liệu benchmark.

---

## 7) Kịch bản demo

### 7.1 Script demo 6 phút

```
[0:00–0:30] Giới thiệu (30 giây)
  - "Đây là PPP Financial Data Marketplace trên Hyperledger Fabric"
  - Hiển thị: sơ đồ kiến trúc 3-org trên slide
  - Nói: "3 org: Regulator, Provider, Buyer. 1 channel pppchannel với CouchDB"

[0:30–1:30] Bước 1 — Provider đăng dataset (60 giây)
  - Mở Provider Dashboard (role = Org2)
  - Fill form: FIN001, credit_score, 10,000 VND, upload file FIN001.csv
  - Click "Đăng dataset" → toast "PENDING_APPROVAL"
  - Switch sang terminal: peer chaincode query GetDataset FIN001
  - Chỉ vào trường status = "PENDING_APPROVAL" trên màn hình

[1:30–2:30] Bước 2 — Regulator duyệt (60 giây)
  - Mở Regulator Panel (role = Org1)
  - Thấy FIN001 trong danh sách Pending
  - Click "Approve" → toast "AVAILABLE"
  - Mở Marketplace → thấy FIN001 xuất hiện ngay lập tức
  - Nói: "Dataset chỉ xuất hiện sau khi được Regulator phê duyệt — cơ chế governance"

[2:30–3:30] Bước 3 — Buyer mua dataset (60 giây)
  - Mở Marketplace (role = Org3)
  - Filter credit_score → thấy FIN001
  - Click "Buy" → modal xác nhận 10,000 VND (mock)
  - Confirm → Order ORD001 tạo thành công
  - Nói: "Payment mock, nhưng transaction ghi vào ledger bất biến"

[3:30–4:30] Bước 4 — Buyer download file (60 giây)
  - Mở My Orders → thấy ORD001, accessGranted = true
  - Click "Download" → file FIN001.csv tải về
  - Nói: "accessGranted được ghi trên blockchain, không thể giả mạo"

[4:30–5:30] Audit & Immutability (60 giây)
  - Mở Regulator → Audit Log → nhập DATASET_FIN001
  - Hiển thị timeline 2 entries: PENDING_APPROVAL → AVAILABLE với txID + timestamp
  - Mở CouchDB Fauxton UI (localhost:5984/_utils)
  - Nói: "Mọi thay đổi trạng thái đều ghi lên ledger, không thể xóa hay sửa"

[5:30–6:00] Kết luận (30 giây)
  - Hiển thị số liệu Caliper: TPS ~XX, latency P95 ~YYms
  - "Hệ thống đáp ứng yêu cầu governance, audit, và hiệu năng tối thiểu cho production-like demo"
```

### 7.2 Checklist trước demo

```
NETWORK & INFRASTRUCTURE
[ ] Docker desktop đang chạy (hoặc Docker daemon trên WSL2)
[ ] ./network.sh up — tất cả container healthy (docker ps)
[ ] Org3 đã join pppchannel
[ ] Chaincode marketplace deployed + instantiated
[ ] CouchDB chạy trên port 5984 (Fauxton accessible)
[ ] Fabric Gateway ports mở: 7051, 9051, 11051

APPLICATION
[ ] npm run dev chạy trên http://localhost:3000
[ ] Env file .env.local có đủ biến
[ ] Crypto paths trong .env.local trỏ đúng (test với /api/health endpoint)
[ ] Role switcher hoạt động (test từng role)

DATA SETUP
[ ] Dataset FIN001 đã xóa (để demo CreateDataset from scratch) HOẶC InitLedger clean
[ ] File FIN001.csv có trong offchain-data/ directory
[ ] SHA-256 hash của FIN001.csv đã tính sẵn (dán vào form khi demo)

BACKUP
[ ] Video recording sẵn sàng (record run 1 lần trước)
[ ] Slide có screenshot của từng bước nếu live demo lỗi
[ ] "Backup txID" biết trước để show terminal nếu UI fail

KIẾN THỨC
[ ] Biết giải thích tại sao dùng Hyperledger Fabric (không phải Ethereum)
[ ] Biết giải thích endorsement policy AND(Org1, Org2)
[ ] Biết giải thích CouchDB vs LevelDB trong context này
[ ] Biết báo số liệu Caliper (TPS, latency) thuộc lòng
```

---

## 8) Kế hoạch benchmark Caliper

### 8.1 Workloads

| Workload | Function | # Workers | TX Count | Mô tả |
|----------|----------|-----------|----------|-------|
| WL-1 | `BuyDataset` | 5, 10, 20, 50 | 200 | Mô phỏng concurrent buyers |
| WL-2 | `QueryDatasetsAvailable` | 5, 10, 20 | 500 | CouchDB read throughput |
| WL-3 | `ApproveDataset` | 1, 2, 5 | 50 | Regulator approve batch |

### 8.2 Caliper Config Structure

```
fabric/caliper/
  benchmarks/
    buy-dataset.yaml
    query-available.yaml
    approve-dataset.yaml
  workloads/
    buy-dataset.js
    query-available.js
  networks/
    fabric-network.yaml
  run-benchmark.sh
```

**File: `buy-dataset.yaml`**
```yaml
test:
  name: BuyDataset Stress Test
  description: Đo TPS và latency khi N buyers mua đồng thời
  rounds:
    - label: buy-5-workers
      txNumber: 200
      rateControl:
        type: fixed-rate
        opts:
          tps: 20
      workload:
        module: workloads/buy-dataset.js
        arguments:
          datasetID: FIN001
          buyerPrefix: BuyerStress
    - label: buy-10-workers
      txNumber: 200
      rateControl:
        type: fixed-rate
        opts:
          tps: 40
      workload:
        module: workloads/buy-dataset.js
```

**File: `workloads/buy-dataset.js`**
```javascript
'use strict';
const { WorkloadModuleBase } = require('@hyperledger/caliper-core');

class BuyDatasetWorkload extends WorkloadModuleBase {
  constructor() { super(); this.txIndex = 0; }

  async initializeWorkloadModule(workerIndex, totalWorkers, roundIndex, roundArguments, sutAdapter, sutContext) {
    await super.initializeWorkloadModule(workerIndex, totalWorkers, roundIndex, roundArguments, sutAdapter, sutContext);
    this.datasetID = roundArguments.datasetID;
    this.prefix = roundArguments.buyerPrefix;
    this.workerIndex = workerIndex;
  }

  async submitTransaction() {
    this.txIndex++;
    const orderID = `ORD-W${this.workerIndex}-${this.txIndex}-${Date.now()}`;
    const req = {
      contractId: 'marketplace',
      contractFunction: 'BuyDataset',
      contractArguments: [orderID, this.datasetID, `${this.prefix}_${orderID}`],
      readOnly: false,
    };
    await this.sutAdapter.sendRequests(req);
  }
}

module.exports.createWorkloadModule = () => new BuyDatasetWorkload();
```

### 8.3 Chỉ số cần đo & trình bày

| Chỉ số | Mục tiêu | Cách đo |
|--------|---------|---------|
| TPS (Transactions Per Second) | ≥ 50 TPS với 20 workers | Caliper report |
| Latency P50 | < 500ms | Caliper report |
| Latency P95 | < 2000ms | Caliper report |
| Success Rate | ≥ 99% | Caliper report |
| Query Throughput | ≥ 100 QPS | WL-2 |

### 8.4 Cách trình bày trong slide

```
Slide "Benchmark Results":
┌─────────────────────────────────────────────────┐
│  TPS vs Workers (BuyDataset)                    │
│  Bar chart: Workers=[5,10,20,50], TPS=[X,Y,Z,W] │
│                                                 │
│  Latency Distribution (CDF)                    │
│  Line chart: P50/P95/P99 across rounds          │
│                                                 │
│  Key Numbers:                                   │
│  • Max TPS: XX at 20 workers                    │
│  • P95 Latency: YY ms                           │
│  • Success Rate: ZZ%                            │
│                                                 │
│  "Phù hợp cho B2B data marketplace quy mô vừa" │
└─────────────────────────────────────────────────┘
```

> **Assumption:** TPS thực tế với test-network (1 peer/org, local Docker) thường đạt 50–150 TPS cho simple invoke. Số cụ thể sẽ phụ thuộc hardware. Nếu thấp hơn kỳ vọng, giải thích: "Đây là single-node test-network, production sẽ scale ngang với nhiều peer."

---

## 9) Cấu trúc repo & lệnh chạy

### 9.1 Cấu trúc thư mục

```
ppp-fin-data-marketplace/
├── README.md                        ← file này
├── docs/
│   ├── architecture-diagram.md      ← Mermaid diagrams
│   ├── api-spec.md                  ← API reference chi tiết
│   └── thesis-outline.md            ← Đề cương khóa luận
├── fabric/
│   ├── scripts/
│   │   ├── network-up.sh            ← Khởi động network + tạo channel + addOrg3
│   │   ├── network-down.sh          ← Dọn dẹp toàn bộ
│   │   └── deploy-cc.sh             ← Deploy/upgrade chaincode
│   └── config/
│       └── configtx-org3.yaml       ← Config cho Org3 (nếu customized)
├── chaincode/
│   └── marketplace/
│       ├── go.mod
│       ├── go.sum
│       ├── marketplace.go           ← Main chaincode
│       ├── marketplace_test.go      ← Unit tests
│       └── META-INF/
│           └── statedb/
│               └── couchdb/
│                   └── indexes/
│                       ├── indexStatus.json
│                       ├── indexCategoryStatus.json
│                       └── indexBuyer.json
├── app/                             ← Next.js application
│   ├── package.json
│   ├── next.config.js
│   ├── .env.local.example
│   └── src/
│       ├── pages/
│       │   ├── index.tsx            ← Marketplace (Buyer)
│       │   ├── provider.tsx         ← Provider Dashboard
│       │   ├── regulator.tsx        ← Regulator Panel
│       │   └── api/
│       │       ├── health.ts
│       │       ├── datasets/
│       │       │   ├── create.ts
│       │       │   ├── list.ts
│       │       │   ├── [id].ts
│       │       │   ├── approve.ts
│       │       │   ├── reject.ts
│       │       │   ├── pending.ts
│       │       │   ├── mine.ts
│       │       │   └── download.ts
│       │       ├── orders/
│       │       │   ├── buy.ts
│       │       │   ├── mine.ts
│       │       │   └── [id].ts
│       │       └── audit/
│       │           └── history.ts
│       ├── lib/
│       │   └── fabric/
│       │       ├── connect.ts       ← Gateway factory
│       │       └── hash.ts          ← SHA-256 helper
│       └── components/
│           ├── RoleSwitcher.tsx
│           ├── DatasetCard.tsx
│           ├── DatasetTable.tsx
│           ├── OrderTable.tsx
│           └── AuditTimeline.tsx
├── offchain-data/                   ← Off-chain files (demo)
│   ├── FIN001.csv
│   ├── FIN002.json
│   └── .gitignore                   ← Ignore sensitive data
└── fabric/caliper/                  ← Benchmark
    ├── benchmarks/
    │   ├── buy-dataset.yaml
    │   └── query-available.yaml
    ├── workloads/
    │   ├── buy-dataset.js
    │   └── query-available.js
    ├── networks/
    │   └── fabric-network.yaml
    └── run-benchmark.sh
```

### 9.2 Lệnh chạy

#### Network up/down

```bash
# Khởi động toàn bộ network
cd fabric/scripts
chmod +x network-up.sh network-down.sh deploy-cc.sh

./network-up.sh
# Nội dung script:
# cd <fabric-samples>/test-network
# ./network.sh down
# ./network.sh up createChannel -c pppchannel -s couchdb
# cd addOrg3 && ./addOrg3.sh up -c pppchannel
# cd ..

# Dọn dẹp
./network-down.sh
# Nội dung: ./network.sh down
```

#### Deploy Chaincode

```bash
./deploy-cc.sh
# Nội dung script:
# FABRIC_CFG_PATH=... peer lifecycle chaincode package ...
# peer lifecycle chaincode install ...
# peer lifecycle chaincode approveformyorg ...
# peer lifecycle chaincode commit \
#   --channelID pppchannel \
#   --name marketplace \
#   --signature-policy "AND('Org1MSP.peer','Org2MSP.peer')" \
#   ...
```

#### App dev

```bash
cd app
cp .env.local.example .env.local
# Chỉnh CRYPTO_BASE trong .env.local

npm install
npm run dev
# → http://localhost:3000
```

#### Unit test chaincode

```bash
cd chaincode/marketplace
go test ./... -v
```

#### Benchmark Caliper

```bash
cd fabric/caliper

# Install Caliper CLI (một lần)
npm install --only=prod @hyperledger/caliper-cli
npx caliper bind --caliper-bind-sut fabric:2.4

# Chạy benchmark
npx caliper launch manager \
  --caliper-workspace . \
  --caliper-networkconfig networks/fabric-network.yaml \
  --caliper-benchconfig benchmarks/buy-dataset.yaml \
  --caliper-flow-only-test

# Kết quả xuất vào: report.html
```

#### Kiểm tra CouchDB Fauxton

```
http://localhost:5984/_utils
# user: admin / pass: adminpw (default test-network)
# Database: pppchannel_marketplace_ (tên tự động)
```

---

## 10) Câu hỏi hội đồng & câu trả lời

| # | Câu hỏi | Câu trả lời ngắn gọn |
|---|---------|---------------------|
| 1 | **Tại sao chọn Hyperledger Fabric thay vì Ethereum?** | Fabric là permissioned blockchain, có native MSP/identity, không cần gas fee, throughput cao hơn (50–300 TPS vs Ethereum ~15 TPS). Phù hợp bài toán doanh nghiệp yêu cầu định danh và phân quyền theo tổ chức. |
| 2 | **Tại sao dùng CouchDB thay vì LevelDB mặc định?** | CouchDB hỗ trợ rich query (JSON selector), cho phép lọc dataset theo category/price/status. LevelDB chỉ hỗ trợ key lookup đơn giản. |
| 3 | **Endorsement policy AND(Org1, Org2) có ý nghĩa gì?** | Đảm bảo không một bên nào (Regulator hay Provider) đơn phương thay đổi trạng thái dataset. Thể hiện cơ chế PPP: quyết định chung, có chữ ký của cả Nhà nước và doanh nghiệp. |
| 4 | **Hash file dùng để làm gì? Có đảm bảo toàn vẹn không?** | SHA-256 của file ghi lên blockchain. Khi Buyer download, app tính lại hash và so sánh. Nếu khớp → file chưa bị sửa. On-chain hash là "digital fingerprint" bất biến. |
| 5 | **Tại sao accessGranted lưu on-chain thay vì database thường?** | Bất biến và audit được. Provider hoặc Admin không thể âm thầm thu hồi quyền truy cập mà không có transaction trên ledger. Mọi thay đổi đều traceable. |
| 6 | **Private Data Collection (PDC) có cần không?** | Trong demo tối giản: không cần vì metadata dataset phù hợp public trên channel. PDC sẽ phù hợp nếu cần giấu thông tin hợp đồng/giá giữa từng cặp Provider-Buyer. Đây là hướng mở rộng tương lai. |
| 7 | **Mock payment có điểm yếu gì?** | Không có atomicity thật giữa payment và accessGranted nếu giao dịch thật. Trong thực tế cần tích hợp HTLC hoặc payment provider API trước khi submit chaincode. Demo chứng minh logic business, không tập trung vào payment protocol. |
| 8 | **TPS xx có đủ cho production không?** | Test-network 1-peer/org, local Docker — không phải mục tiêu production. Horizontal scaling (thêm peer, thêm orderer) sẽ tăng TPS. Kết quả benchmark chứng minh logic đúng và hệ thống không bottleneck ở chaincode logic. |
| 9 | **Nếu Regulator bị hack, toàn bộ dataset PENDING có bị approve không?** | Endorsement policy AND(Org1, Org2) ngăn điều này: kể cả Org1 bị compromise, Org2 phải cùng endorse. Ngoài ra, mọi hành động ghi ledger — dễ phát hiện qua audit log tức thì. |
| 10 | **Tại sao không dùng Fabric Token (FabToken / ERC-20 on Fabric)?** | FabToken bị deprecated từ Fabric 2.x. Token trên Fabric phức tạp hơn và ngoài scope khóa luận. Mock payment đủ để chứng minh luồng business logic. |
| 11 | **GetHistory() trả gì? Có thể bị xóa không?** | Trả toàn bộ lịch sử thay đổi của key (txID + timestamp + value + isDelete). Ledger Fabric là append-only — không xóa được lịch sử kể cả admin. |
| 12 | **Tại sao không dùng channel riêng cho từng org?** | Multi-channel tăng complexity không cần thiết cho scope demo. Single channel đủ với phân quyền MSP trong chaincode. Multi-channel hữu ích khi cần data isolation thật sự giữa các nhóm org. |
| 13 | **File thật lưu ở đâu? Có an toàn không?** | Off-chain local FS (demo) hoặc MinIO/S3. On-chain chỉ lưu hash. Trong production cần encrypt file + ACL ở storage layer. Hash on-chain đảm bảo integrity, không đảm bảo confidentiality. |
| 14 | **Làm thế nào kiểm tra Buyer A không xem được Order của Buyer B?** | `GetOrdersByBuyer` query theo `buyer == ctx.GetMSPID()` (inject từ identity cert, không phải input của user). Buyer không thể forge MSPID vì Fabric enforce identity. |
| 15 | **Hệ thống scale thế nào nếu có 1000 provider và 10000 buyer?** | Thêm peers (horizontal scale), dùng peer gossip để sync. CouchDB index giúp query không degraded. Orderer cluster RAFT scale theo số orderer node. Đây là production consideration — thesis tập trung vào correctness và governance. |

---

## Ghi chú cuối

> Tài liệu này là **artefact kỹ thuật** dùng cho phát triển và bảo vệ khóa luận. Mọi assumption đã được ghi rõ. Khi bắt đầu implement, ưu tiên **Week 1 → chaincode Go hoạt động** trước, phần UI/API có thể làm song song ở tuần 2–3.

**Stack tóm tắt:**
- Fabric 2.5 LTS + fabric-samples test-network
- Chaincode: Go 1.21 + `fabric-contract-api-go`
- SDK: `@hyperledger/fabric-gateway` (Node.js)
- Frontend: Next.js 14 + TypeScript + Tailwind CSS
- Storage: CouchDB (world state) + Local FS (off-chain)
- Benchmark: Hyperledger Caliper 0.5
