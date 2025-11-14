import { IsString, IsNumber, IsPositive, IsNotEmpty } from 'class-validator';

export class PlaceBidDto {
  @IsString()
  @IsNotEmpty()
  auctionId: string;

  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
