import { Attribute } from 'src/constants/types/attribute.type';

export const mapAttributes = (
  skuAttributes: Record<string, unknown>,
): Attribute[] => {
  return Object.entries(skuAttributes).map(([key, value]) => ({
    key,
    value,
  }));
};
