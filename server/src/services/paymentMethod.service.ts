import {
  manualMethodIsPayable,
  PAYABLE_MESSAGE,
} from '@dreamora/shared';
import type {
  CreatePaymentMethodInput,
  UpdatePaymentMethodInput,
} from '@dreamora/shared';
import { PaymentMethod } from '../models/PaymentMethod.model.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Payment-method configuration logic (CLAUDE.md §15). Methods are
 * admin-configured; COD needs no account details while the three manual
 * methods carry the info a customer needs to pay. v1 decision: at most ONE
 * method per type (COD / Bank Transfer / Easypaisa / JazzCash), enforced here
 * so the checkout selection stays clean — a second config of the same type is
 * a 409. Multiple accounts per type is a documented future enhancement.
 *
 * Public reads expose account details on purpose: the customer needs the
 * account number / IBAN / QR to complete a manual transfer.
 */

const METHOD_SORT = { sortOrder: 1, label: 1 } as const;

export async function listPublicPaymentMethods() {
  return PaymentMethod.find({ isActive: true }).sort(METHOD_SORT).lean();
}

export async function listAdminPaymentMethods() {
  return PaymentMethod.find({}).sort(METHOD_SORT).lean();
}

export async function getPaymentMethodById(id: string) {
  const method = await PaymentMethod.findById(id).lean();
  if (!method) throw ApiError.notFound('Payment method not found.');
  return method;
}

export async function createPaymentMethod(input: CreatePaymentMethodInput) {
  // The shared create schema already enforced the "manual method must be
  // payable" rule; here we only add the DB-dependent one-per-type rule.
  if (await PaymentMethod.exists({ type: input.type })) {
    throw ApiError.conflict(
      `A ${input.type} payment method already exists. Edit the existing one instead.`,
    );
  }
  const method = await PaymentMethod.create({
    type: input.type,
    label: input.label.trim(),
    accountTitle: input.accountTitle,
    accountNumber: input.accountNumber,
    iban: input.iban,
    qrImage: input.qrImage,
    instructions: input.instructions,
    isActive: input.isActive ?? true,
    sortOrder: input.sortOrder ?? 0,
  });
  return method.toJSON();
}

export async function updatePaymentMethod(id: string, input: UpdatePaymentMethodInput) {
  const method = await PaymentMethod.findById(id);
  if (!method) throw ApiError.notFound('Payment method not found.');

  // `type` is immutable after creation, so it is not accepted here.
  if (input.label !== undefined) method.label = input.label.trim();
  if (input.accountTitle !== undefined) method.accountTitle = input.accountTitle;
  if (input.accountNumber !== undefined) method.accountNumber = input.accountNumber;
  if (input.iban !== undefined) method.iban = input.iban;
  if (input.qrImage !== undefined) method.qrImage = input.qrImage;
  if (input.instructions !== undefined) method.instructions = input.instructions;
  if (input.isActive !== undefined) method.isActive = input.isActive;
  if (input.sortOrder !== undefined) method.sortOrder = input.sortOrder;

  // Re-check the manual-payable rule against the MERGED document — a PATCH
  // could otherwise clear the last payable detail on a manual method.
  if (
    !manualMethodIsPayable({
      type: method.type,
      accountNumber: method.accountNumber,
      iban: method.iban,
      qrImage: method.qrImage,
      instructions: method.instructions,
    })
  ) {
    throw ApiError.badRequest(PAYABLE_MESSAGE, [
      { field: 'accountNumber', message: PAYABLE_MESSAGE },
    ]);
  }

  await method.save();
  return method.toJSON();
}

export async function deletePaymentMethod(id: string) {
  const method = await PaymentMethod.findById(id);
  if (!method) throw ApiError.notFound('Payment method not found.');
  await method.deleteOne();
}

export async function reorderPaymentMethods(items: Array<{ id: string; sortOrder: number }>) {
  await PaymentMethod.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { sortOrder: item.sortOrder } },
      },
    })),
  );
  return listAdminPaymentMethods();
}
