'use strict';

/**
 * buy-dataset.js — Caliper workload cho BuyDataset
 * Mỗi TX tạo 1 Order với orderID unique (workerIndex + txIndex + timestamp)
 */
const { WorkloadModuleBase } = require('@hyperledger/caliper-core');

class BuyDatasetWorkload extends WorkloadModuleBase {
  constructor() {
    super();
    this.txIndex = 0;
    this.datasetID = 'FIN001';
    this.prefix = 'StressBuyer';
  }

  async initializeWorkloadModule(
    workerIndex, totalWorkers, roundIndex, roundArguments, sutAdapter, sutContext
  ) {
    await super.initializeWorkloadModule(
      workerIndex, totalWorkers, roundIndex, roundArguments, sutAdapter, sutContext
    );
    this.datasetID = roundArguments.datasetID || 'FIN001';
    this.prefix = roundArguments.buyerPrefix || 'Buyer';
    this.workerIndex = workerIndex;
  }

  async submitTransaction() {
    this.txIndex++;
    // OrderID unique: prefix-worker-txIdx-timestamp
    const orderID = `${this.prefix}-W${this.workerIndex}-TX${this.txIndex}-${Date.now()}`;
    const buyerName = `${this.prefix}_${this.workerIndex}`;

    const request = {
      contractId: 'marketplace',
      contractFunction: 'BuyDataset',
      contractArguments: [orderID, this.datasetID, buyerName],
      readOnly: false,
    };

    await this.sutAdapter.sendRequests(request);
  }
}

module.exports.createWorkloadModule = () => new BuyDatasetWorkload();
