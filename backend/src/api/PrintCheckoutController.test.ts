import type * as express from 'express';
import MerchInternalVariant from '../enum/MerchInternalVariant';
import * as MerchCheckoutService from '../business/merch/MerchCheckoutService';
import * as ProductRegistry from '../business/merch/ProductRegistry';
import { PrintCheckoutController } from './PrintCheckoutController';

jest.mock('./auth/userAuthUtils', () => ({
  getUserFromRequestOrCreateAndSetCookie: jest.fn().mockResolvedValue(7),
}));
jest.mock('../business/users/UserService', () => ({
  getUser: jest.fn().mockResolvedValue({ id: 7, email: 'a@b.c' }),
}));
jest.mock('../business/merch/ProductRegistry', () => ({
  getAvailableProducts: jest.fn(),
}));
jest.mock('../business/merch/merchCatalog', () => ({
  ...jest.requireActual<typeof import('../business/merch/merchCatalog')>(
    '../business/merch/merchCatalog'
  ),
  getMerchDescription: (variant: string) => `About ${variant}`,
}));
jest.mock('../business/merch/MerchCheckoutService', () => ({
  createMerchCheckoutSession: jest
    .fn()
    .mockResolvedValue({ sessionId: 'cs_1', url: 'http://pay' }),
}));

const urls = { successUrl: 'http://s', cancelUrl: 'http://c' };
const req = {} as express.Request;

describe('PrintCheckoutController.createPrintSession', () => {
  beforeEach(() => jest.clearAllMocks());

  it('checks out a single print', async () => {
    const result = await new PrintCheckoutController().createPrintSession(
      {
        ...urls,
        items: [
          {
            photoIdentifier: 'p1',
            variant: MerchInternalVariant.PRINT_8X12,
            quantity: 2,
            colorize: true,
          },
        ],
      },
      req
    );

    expect(result).toEqual({ sessionId: 'cs_1', url: 'http://pay' });
    expect(
      MerchCheckoutService.createMerchCheckoutSession
    ).toHaveBeenCalledWith({
      ...urls,
      user: { id: 7, email: 'a@b.c' },
      items: [
        {
          variant: MerchInternalVariant.PRINT_8X12,
          quantity: 2,
          print: { photoIdentifier: 'p1', colorize: true },
        },
      ],
    });
  });

  it('checks out several prints of different photos in one session', async () => {
    await new PrintCheckoutController().createPrintSession(
      {
        ...urls,
        items: [
          {
            photoIdentifier: 'p1',
            variant: MerchInternalVariant.PRINT_8X12,
            quantity: 2,
            colorize: true,
          },
          {
            photoIdentifier: 'p2',
            variant: MerchInternalVariant.PRINT_4X6,
            quantity: 1,
            colorize: false,
          },
        ],
      },
      req
    );

    expect(
      jest.mocked(MerchCheckoutService.createMerchCheckoutSession).mock
        .calls[0][0].items
    ).toEqual([
      {
        variant: MerchInternalVariant.PRINT_8X12,
        quantity: 2,
        print: { photoIdentifier: 'p1', colorize: true },
      },
      {
        variant: MerchInternalVariant.PRINT_4X6,
        quantity: 1,
        print: { photoIdentifier: 'p2', colorize: false },
      },
    ]);
  });
});

describe('PrintCheckoutController.getAvailableProducts', () => {
  it('adds each print description, and the frame of the WHCC framed prints only', async () => {
    jest.mocked(ProductRegistry.getAvailableProducts).mockResolvedValue([
      {
        variant: MerchInternalVariant.PRINT_8X12,
        label: '8×12 print',
        priceAmount: 1900,
      },
      {
        variant: MerchInternalVariant.FRAMED_PRINT_8X12_WALL,
        label: '8×12 framed wall print',
        priceAmount: 5900,
      },
      {
        variant: MerchInternalVariant.FRAMED_PRINT_5X7_EASEL,
        label: '5×7 framed tabletop print',
        priceAmount: 3900,
      },
    ]);

    const controller = new PrintCheckoutController();
    const products = await controller.getAvailableProducts();

    expect(controller.getHeaders()).toEqual({
      'Cache-Control': 'public, max-age=300',
    });
    expect(products.map((p) => p.description)).toEqual([
      `About ${MerchInternalVariant.PRINT_8X12}`,
      `About ${MerchInternalVariant.FRAMED_PRINT_8X12_WALL}`,
      `About ${MerchInternalVariant.FRAMED_PRINT_5X7_EASEL}`,
    ]);
    expect(products.map((p) => p.frame)).toEqual([
      undefined,
      {
        moulding: 'gallery_fine_black',
        printShortSideInches: 8,
        printLongSideInches: 12,
      },
      {
        moulding: 'gallery_fine_black',
        printShortSideInches: 5,
        printLongSideInches: 7,
      },
    ]);
  });

  it('flags the discontinued 4×6 print', async () => {
    jest.mocked(ProductRegistry.getAvailableProducts).mockResolvedValue([
      {
        variant: MerchInternalVariant.PRINT_4X6,
        label: '4×6 print',
        priceAmount: 900,
      },
      {
        variant: MerchInternalVariant.PRINT_8X12,
        label: '8×12 print',
        priceAmount: 1900,
      },
    ]);

    const products = await new PrintCheckoutController().getAvailableProducts();

    expect(products.map((p) => [p.variant, p.discontinued])).toEqual([
      [MerchInternalVariant.PRINT_4X6, true],
      [MerchInternalVariant.PRINT_8X12, false],
    ]);
  });
});
