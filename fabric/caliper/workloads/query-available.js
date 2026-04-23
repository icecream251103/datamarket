'use strict';

/**
 * query-available.js — Caliper workload cho QueryDatasetsAvailable
 * Đo throughput của CouchDB rich query (evaluate/read-only)
 */
const { WorkloadModuleBase } = require('@hyperledger/caliper-core');

const CATEGORIES = ['credit_score', 'transaction', 'risk', ''];

class QueryAvailableWorkload extends WorkloadModuleBase {
  constructor() {
    super();
    this.txIndex = 0;
  }

  async initializeWorkloadModule(...args) {
    await super.initializeWorkloadModule(...args);
  }

  async submitTransaction() {
    this.txIndex++;
    // Round-robin qua các categories để test diverse queries
    const category = CATEGORIES[this.txIndex % CATEGORIES.length];

    const request = {
      contractId: 'marketplace',
      contractFunction: 'QueryDatasetsAvailable',
      contractArguments: [category],
      readOnly: true,  // evaluateTransaction
    };

    await this.sutAdapter.sendRequests(request);
  }
}

module.exports.createWorkloadModule = () => new QueryAvailableWorkload();
