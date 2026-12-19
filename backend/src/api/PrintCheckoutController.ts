import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  Route,
  Security,
} from '@tsoa/runtime';
import * as express from 'express';
import { HttpError, InternalServerError } from 'http-errors';
import { getUserFromRequestOrCreateAndSetCookie } from './auth/userAuthUtils';

import * as MerchCheckoutService from '../business/merch/MerchCheckoutService';
import {
  getMerchDescription,
  PRINT_VARIANTS,
} from '../business/merch/merchCatalog';
import { getWhccFrame, type PrintFrame } from '../business/merch/printCatalog';
import * as ProductRegistry from '../business/merch/ProductRegistry';
import * as UserService from '../business/users/UserService';
import MerchInternalVariant from '../enum/MerchInternalVariant';

interface PrintSessionItem {
  photoIdentifier: string;
  variant: MerchInternalVariant;
  quantity: number;
  colorize: boolean;
}

interface PrintSessionRequest {
  successUrl: string;
  cancelUrl: string;
  items: PrintSessionItem[];
}

interface PrintProductApiResponse {
  variant: MerchInternalVariant;
  label: string;
  priceAmount: number;
  description?: string;
  frame?: PrintFrame;
}

@Route('print-checkout')
export class PrintCheckoutController extends Controller {
  @Security('user-token')
  @Post('/session')
  public async createPrintSession(
    @Body() body: PrintSessionRequest,
    @Request() req: express.Request
  ): Promise<{ sessionId: string; url: string }> {
    const userId = await getUserFromRequestOrCreateAndSetCookie(req);
    const user = await UserService.getUser(userId);

    try {
      const { successUrl, cancelUrl, items } = body;
      return await MerchCheckoutService.createMerchCheckoutSession({
        successUrl,
        cancelUrl,
        user,
        items: items.map(
          ({ variant, quantity, photoIdentifier, colorize }) => ({
            variant,
            quantity,
            print: { photoIdentifier, colorize },
          })
        ),
      });
    } catch (err) {
      if (err instanceof HttpError) {
        throw err;
      }
      console.error('Failed to create print checkout session', err);
      throw new InternalServerError('Failed to create session');
    }
  }

  @Get('/available-products')
  public async getAvailableProducts(): Promise<PrintProductApiResponse[]> {
    // 4×6 is no longer sold, but stays in the catalog for fulfilment and past orders.
    const products = await ProductRegistry.getAvailableProducts(
      PRINT_VARIANTS.filter(
        (variant) => variant !== MerchInternalVariant.PRINT_4X6
      )
    );

    // The catalog is public and only changes when a price does, so let browsers and
    // shared caches hold onto it for a few minutes.
    this.setHeader('Cache-Control', 'public, max-age=300');

    return products.map((product) => ({
      ...product,
      description: getMerchDescription(product.variant),
      frame: getWhccFrame(product.variant),
    }));
  }
}
