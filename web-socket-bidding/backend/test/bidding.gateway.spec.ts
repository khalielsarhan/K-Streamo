import { Test, TestingModule } from '@nestjs/testing';
import { WsException } from '@nestjs/websockets';
import { BiddingGateway } from '../bidding.gateway';
import { BiddingService } from '../bidding.service';
import { PlaceBidDto } from '../dto/place-bid.dto';

describe('BiddingGateway', () => {
  let gateway: BiddingGateway;
  let biddingService: BiddingService;

  const mockBiddingService = {
    getCurrentBid: jest.fn(),
    getBidHistory: jest.fn(),
    placeBid: jest.fn(),
  };

  const mockClient = {
    id: 'test-client-id',
    join: jest.fn(),
    leave: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    handshake: {
      query: {
        auctionId: 'auction-1',
      },
    },
    rooms: new Set(['auction:auction-1']),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BiddingGateway,
        {
          provide: BiddingService,
          useValue: mockBiddingService,
        },
      ],
    }).compile();

    gateway = module.get<BiddingGateway>(BiddingGateway);
    biddingService = module.get<BiddingService>(BiddingService);

    // Mock server property
    gateway.server = {
      to: jest.fn().mockReturnValue({
        emit: jest.fn(),
      }),
    } as any;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('handleConnection', () => {
    it('should handle successful connection', async () => {
      const currentBid = { amount: 100, userId: 'user-1' };
      const bidHistory = [{ amount: 100, userId: 'user-1' }];

      mockBiddingService.getCurrentBid.mockResolvedValue(currentBid);
      mockBiddingService.getBidHistory.mockResolvedValue(bidHistory);

      await gateway.handleConnection(mockClient as any);

      expect(mockClient.join).toHaveBeenCalledWith('auction:auction-1');
      expect(mockClient.emit).toHaveBeenCalledWith('currentBid', currentBid);
      expect(mockClient.emit).toHaveBeenCalledWith('bidHistory', bidHistory);
    });

    it('should disconnect client if no auctionId provided', async () => {
      const clientWithoutAuction = {
        ...mockClient,
        handshake: { query: {} },
      };

      await gateway.handleConnection(clientWithoutAuction as any);

      expect(clientWithoutAuction.disconnect).toHaveBeenCalled();
    });
  });

  describe('handlePlaceBid', () => {
    it('should place bid successfully', async () => {
      const placeBidDto: PlaceBidDto = {
        auctionId: 'auction-1',
        userId: 'user-1',
        amount: 150,
      };

      const newBid = {
        ...placeBidDto,
        id: 'bid-1',
        timestamp: new Date(),
      };

      mockBiddingService.getCurrentBid.mockResolvedValue({ amount: 100 });
      mockBiddingService.placeBid.mockResolvedValue(newBid);

      await gateway.handlePlaceBid(mockClient as any, placeBidDto);

      expect(mockBiddingService.placeBid).toHaveBeenCalledWith({
        ...placeBidDto,
        socketId: mockClient.id,
      });
      expect(gateway.server.to).toHaveBeenCalledWith('auction:auction-1');
    });

    it('should reject bid if amount is too low', async () => {
      const placeBidDto: PlaceBidDto = {
        auctionId: 'auction-1',
        userId: 'user-1',
        amount: 50, // Lower than current bid
      };

      mockBiddingService.getCurrentBid.mockResolvedValue({ amount: 100 });

      await gateway.handlePlaceBid(mockClient as any, placeBidDto);

      expect(mockClient.emit).toHaveBeenCalledWith('bidError', {
        message: 'Bid amount must be higher than current bid',
      });
      expect(mockBiddingService.placeBid).not.toHaveBeenCalled();
    });
  });
});