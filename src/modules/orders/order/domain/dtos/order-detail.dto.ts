// TODO(P5): viết lại theo thiết kế order mới
export class OrderDetailDto {
  productSerial: { id: string; serialNumber: string }
  unitPrice: number
  tax: number
}
