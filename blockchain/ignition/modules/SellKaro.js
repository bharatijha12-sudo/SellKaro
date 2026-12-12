const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

/**
 * Hardhat Ignition deployment module for all four SellKaro registries
 * with role wiring and DisputeRegistry authorization.
 */
module.exports = buildModule("SellKaroModule", (m) => {
  const owner = m.getParameter("owner", m.getAccount(0));
  const operator = m.getParameter("operator", m.getAccount(0));
  const reviewer = m.getParameter("reviewer", m.getAccount(1));

  const identityRegistry = m.contract("IdentityRegistry", [owner]);
  const productRegistry = m.contract("ProductRegistry", [owner, identityRegistry]);
  const transactionRegistry = m.contract("TransactionRegistry", [owner]);
  const disputeRegistry = m.contract("DisputeRegistry", [owner, transactionRegistry]);

  m.call(identityRegistry, "setOperator", [operator, true], { id: "Identity_SetOperator" });
  m.call(identityRegistry, "setReviewer", [reviewer, true], { id: "Identity_SetReviewer" });

  m.call(productRegistry, "setOperator", [operator, true], { id: "Product_SetOperator" });
  m.call(productRegistry, "setReviewer", [reviewer, true], { id: "Product_SetReviewer" });

  m.call(transactionRegistry, "setOperator", [operator, true], { id: "Transaction_SetOperator" });
  m.call(transactionRegistry, "setReviewer", [reviewer, true], { id: "Transaction_SetReviewer" });
  m.call(transactionRegistry, "setDisputeRegistry", [disputeRegistry], {
    id: "Transaction_SetDisputeRegistry",
  });

  m.call(disputeRegistry, "setOperator", [operator, true], { id: "Dispute_SetOperator" });
  m.call(disputeRegistry, "setReviewer", [reviewer, true], { id: "Dispute_SetReviewer" });

  return {
    identityRegistry,
    productRegistry,
    transactionRegistry,
    disputeRegistry,
  };
});
