import client from '../../api-client';
import { ListResponse } from '../../definitions';
import {
	CreatePaymentDto,
	IPaymentProcessDto,
	IPaymentProcessResult,
	Payment,
	PaymentForSheet,
	PaymentSumDto,
} from './payments.types';

export class PaymentsClient {
	async getAll(): Promise<Payment[]> {
		const { data } = (await client.get(`/admin/payments`)) as ListResponse<Payment>;
		return data as Payment[];
	}

	async getAllForSheet() {
		const params = new URLSearchParams();
		params.append('sheet', 'true');
		const result = await client.get(`/admin/payments?${params}`);

		return result as PaymentForSheet[];
	}

	async getById(id: string): Promise<Payment | null> {
		const result = await client.get(`/admin/payments/${id}`);
		return result as Payment;
	}

	async getPendingManualByShortId(shortId: string): Promise<Payment | null> {
		const result = await client.get(`/admin/payments/manual/${shortId}`);
		return result as Payment;
	}

	async create(dto: CreatePaymentDto): Promise<Payment | null> {
		const result = await client.post(`/admin/payments`, {
			body: JSON.stringify(dto),
		});
		return result as Payment | null;
	}

	async update(id: string, dto: Partial<CreatePaymentDto>): Promise<Payment> {
		const result = await client.patch(`/admin/payments/${id}`, {
			body: JSON.stringify(dto),
		});
		return result as Payment;
	}

	async delete(id: string): Promise<Payment> {
		const result = await client.delete(`/admin/payments/${id}`);
		return result as Payment;
	}

	async sum(): Promise<PaymentSumDto> {
		const result = await client.get('/admin/payments/sum');
		return result as PaymentSumDto;
	}

	async getAllByDateRange(from: string, to: string): Promise<Payment[]> {
		const params = new URLSearchParams();
		if (from) {
			params.append('from', from);
		}

		if (to) {
			params.append('to', to);
		}
		const result = (await client.get(`/admin/payments?${params}`)) as ListResponse<Payment>;
		return result.data as Payment[];
	}

	async getAllByUserId(userId: number): Promise<Payment[]> {
		const result = (await client.get(`/admin/payments?userId=${userId}`)) as ListResponse<Payment>;
		return result.data as Payment[];
	}

	async export() {
		return await client.post('/admin/payments/export');
	}

	async init(userId: number, planId: number): Promise<string> {
		const response: Payment = await client.post(`/admin/payments/init`, {
			body: JSON.stringify({
				userId,
				planId,
			}),
		});
		return response.id;
	}

	async approve(id: string) {
		return await client.post(`/admin/payments/approve/${id}`);
	}

	async process(
		id: string,
		{ nalog = false, dependants = false, referral = false }: IPaymentProcessDto,
	): Promise<IPaymentProcessResult> {
		return await client.post(`/admin/payments/process/${id}`, {
			body: JSON.stringify({
				nalog: nalog,
				dependants,
				referral,
			}),
		});
	}

	async launch(userId: number, planId: number, messageId: number) {
		return await client.post('/admin/payments/launch', {
			body: JSON.stringify({ userId, planId, messageId }),
		});
	}
}
