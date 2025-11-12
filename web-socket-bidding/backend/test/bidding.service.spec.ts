import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BiddingService } from '../bidding.service';
import { RedisService } from '../../redis/redis.service';
import { Bid } from '../entities/bid.entity';

describe('BiddingService', () => {
  let service: BiddingService;
  let bidRepository: Repository<Bid>;
  let redisService: RedisService;

  const mockBidRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockRedisService = {
    set: jest.fn(),
    get: jest.fn(),
    lpush: jest.fn(),
    lrange: jest.fn(),
    ltrim: jest.fn(),
    pipeline: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BiddingService,
        {
          provide: getRepositoryToken(Bid),
          useValue: mockBidRepository,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<BiddingService>(BiddingService);
    bidRepository = module.get<Repository<Bid>>(getRepositoryToken(Bid));
    redisService = module.get<RedisService>(RedisService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('placeBid', () => {
    it('should place a bid successfully', async () => {
      const placeBidDto = {
        auctionId: 'auction-1',
        userId: 'user-1',
        amount: 100,
        socketId: 'socket-1',
      };

      const savedBid = {
        id: 'bid-1',
        ...placeBidDto,
        timestamp: new Date(),
      };

      mockBidRepository.create.mockReturnValue(placeBidDto);
      mockBidRepository.save.mockResolvedValue(savedBid);
      mockRedisService.set.mockResolvedValue('OK');
      mockRedisService.lpush.mockResolvedValue(1);
      mockRedisService.ltrim.mockResolvedValue('OK');

      const result = await service.placeBid(placeBidDto);

      expect(result).toEqual(savedBid);
      expect(mockBidRepository.create).toHaveBeenCalledWith(placeBidDto);
      expect(mockBidRepository.save).toHaveBeenCalledWith(placeBidDto);
      expect(mockRedisService.set).toHaveBeenCalled();
      expect(mockRedisService.lpush).toHaveBeenCalled();
    });
  });

  describe('getCurrentBid', () => {
    it('should return current bid from Redis cache', async () => {
      const cachedBid = {
        amount: 100,
        userId: 'user-1',
        timestamp: new Date(),
      };

      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedBid));

      const result = await service.getCurrentBid('auction-1');

      expect(result).toEqual(cachedBid);
      expect(mockRedisService.get).toHaveBeenCalledWith('current_bid:auction-1');
    });

    it('should fallback to database if Redis cache is empty', async () => {
      const dbBid = {
        id: 'bid-1',
        auctionId: 'auction-1',
        userId: 'user-1',
        amount: 100,
        timestamp: new Date(),
      };

      mockRedisService.get.mockResolvedValue(null);
      mockBidRepository.findOne.mockResolvedValue(dbBid);
      mockRedisService.set.mockResolvedValue('OK');

      const result = await service.getCurrentBid('auction-1');

      expect(result).toEqual(dbBid);
      expect(mockBidRepository.findOne).toHaveBeenCalled();
      expect(mockRedisService.set).toHaveBeenCalled();
    });
  });
});