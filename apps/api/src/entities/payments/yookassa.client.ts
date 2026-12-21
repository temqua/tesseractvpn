import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import env from '../../env';
import { isJSONErrorResponse } from '../../utils';
import { IPayment, IYookassaError } from './yookassa.definitions';

@Injectable()
export class YookassaClient {
  private credentials(test: boolean) {
    const username = test ? env.YOOKASSA_TEST_USERNAME : env.YOOKASSA_USERNAME;
    const password = test ? env.YOOKASSA_TEST_PASSWORD : env.YOOKASSA_PASSWORD;
    return btoa(`${username}:${password}`);
  }

  async getPayment(id: string, test = true): Promise<IPayment> {
    const response = await fetch(`https://api.yookassa.ru/v3/payments/${id}`, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${this.credentials(test)}`,
      },
    });
    if (!response.ok && isJSONErrorResponse(response)) {
      const responseBody = <IYookassaError>await response.json();
      throw new Error(
        `YooKassa get payment failed (${response.status}): ${JSON.stringify(responseBody)}`,
      );
    }
    if (!response.ok) {
      throw new Error(`YooKassa get payment failed (${response.status})`);
    }
    return <IPayment>await response.json();
  }

  async checkout(
    amount: number,
    paymentId: string,
    test = true,
  ): Promise<IPayment> {
    const encodedCredentials = this.credentials(test);
    const body = {
      amount: {
        value: amount.toFixed(2),
        currency: 'RUB',
      },
      confirmation: {
        type: 'redirect',
        return_url: 'https://t.me/tesseract_users_bot',
      },
      capture: true,
      description: `Платёж ${paymentId}`,
      metadata: {
        id: paymentId,
      },
    };
    const response = await fetch('https://api.yookassa.ru/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${encodedCredentials}`,
        'Content-Type': 'application/json',
        'Idempotence-Key': randomUUID(),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok && isJSONErrorResponse(response)) {
      const responseBody = <IYookassaError>await response.json();
      throw new Error(
        `YooKassa checkout failed (${response.status}): ${JSON.stringify(responseBody)}`,
      );
    }
    if (!response.ok) {
      throw new Error(`YooKassa checkout failed (${response.status})`);
    }
    const payment = <IPayment>await response.json();

    return payment;
  }
}
