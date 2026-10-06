const router = require('express').Router();
const { Payment, Order, Purchase, JournalEntry, sequelize } = require('../models');
const { createPaymentJournal, reverseJournal } = require('../services/accountingService');

router.get('/', async (req, res, next) => {
  try { res.json(await Payment.findAll({ include: [Order, Purchase], order: [['date', 'DESC']] })); } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { order_id, purchase_id, amount, method, date, direction = 'RECEIPT' } = req.body;
    if (!['RECEIPT', 'PAYMENT'].includes(direction)) return res.status(400).json({ error: 'direction must be RECEIPT or PAYMENT' });
    if (!date || !method || Number(amount) <= 0) return res.status(400).json({ error: 'positive amount, method and date are required' });
    const result = await sequelize.transaction(async transaction => {
      if (order_id && purchase_id) { const e = new Error('A payment can be linked to an order or a purchase, not both'); e.statusCode = 400; throw e; }
      if (order_id) {
        const order = await Order.findByPk(order_id, { transaction, lock: transaction.LOCK.UPDATE });
        if (!order || order.status === 'CANCELLED') { const e = new Error('Valid non-cancelled order is required'); e.statusCode = 400; throw e; }
        if (order.status !== 'CONFIRMED') { const e = new Error('Order must be confirmed before recording a payment'); e.statusCode = 400; throw e; }
        const paid = Number(await Payment.sum('amount', { where: { order_id, status: 'COMPLETED' }, transaction }) || 0);
        if (paid + Number(amount) > Number(order.amount) + 0.005) { const e = new Error(`Payment exceeds order outstanding balance of ${(Math.max(0, Number(order.amount)-paid)).toFixed(2)}`); e.statusCode = 400; throw e; }
      }
      if (purchase_id) {
        const purchase = await Purchase.findByPk(purchase_id, { transaction, lock: transaction.LOCK.UPDATE });
        if (!purchase || purchase.status === 'CANCELLED') { const e = new Error('Valid non-cancelled purchase is required'); e.statusCode = 400; throw e; }
        if (purchase.status !== 'CONFIRMED') { const e = new Error('Purchase must be confirmed before recording a payment'); e.statusCode = 400; throw e; }
        const paid = Number(await Payment.sum('amount', { where: { purchase_id, status: 'COMPLETED' }, transaction }) || 0);
        if (paid + Number(amount) > Number(purchase.amount) + 0.005) { const e = new Error(`Payment exceeds purchase outstanding balance of ${(Math.max(0, Number(purchase.amount)-paid)).toFixed(2)}`); e.statusCode = 400; throw e; }
      }
      const payment = await Payment.create({ order_id, purchase_id, amount, method, date, status:'COMPLETED' }, { transaction });
      payment.setDataValue('direction', direction);
      const journal = await createPaymentJournal(payment, transaction);
      return { payment, journal };
    });
    res.status(201).json(result);
  } catch (e) { next(e); }
});

router.post('/:id/reverse', async (req, res, next) => {
  try {
    const result = await sequelize.transaction(async transaction => {
      const payment = await Payment.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!payment) { const e = new Error('Payment not found'); e.statusCode = 404; throw e; }
      if (payment.status !== 'COMPLETED') { const e = new Error('Only COMPLETED payments can be reversed'); e.statusCode = 400; throw e; }
      const journal = await JournalEntry.findOne({ where: { reference: `PAY-${payment.id}` }, transaction, lock: transaction.LOCK.UPDATE });
      if (!journal) { const e = new Error('Payment journal not found'); e.statusCode = 500; throw e; }
      const reversal = await reverseJournal(journal.id, transaction);
      await payment.update({ status: 'CANCELLED' }, { transaction });
      return { payment, reversal };
    });
    res.json(result);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try { const item = await Payment.findByPk(req.params.id); if (!item) return res.status(404).json({ error: 'Payment not found' }); res.json(item); } catch (e) { next(e); }
});
module.exports = router;
