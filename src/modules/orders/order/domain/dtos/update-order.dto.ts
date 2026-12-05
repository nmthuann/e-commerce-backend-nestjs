import { OrderStatus } from 'src/constants/enums/order-status.enum';

export class UpdateOrderDto {
  status: OrderStatus;
}
