// Barcode lookup API using Open Food Facts
// This is a free API that works for food products

interface ProductInfo {
  name: string;
  brand?: string;
  price?: number;
  imageUrl?: string;
  found: boolean;
}

export async function lookupBarcode(barcode: string): Promise<ProductInfo> {
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`
    );

    if (!response.ok) {
      return { name: '', found: false };
    }

    const data = await response.json();

    if (data.status === 1 && data.product) {
      const product = data.product;
      return {
        name: product.product_name || product.product_name_en || '',
        brand: product.brands || '',
        imageUrl: product.image_small_url || product.image_url || '',
        found: true,
      };
    }

    return { name: '', found: false };
  } catch (error) {
    console.error('Barcode lookup error:', error);
    return { name: '', found: false };
  }
}

// Format barcode for display
export function formatBarcode(barcode: string): string {
  // EAN-13 format: XXXX XXXX XXXXX
  if (barcode.length === 13) {
    return `${barcode.slice(0, 4)} ${barcode.slice(4, 8)} ${barcode.slice(8)}`;
  }
  // EAN-8 format: XXXX XXXX
  if (barcode.length === 8) {
    return `${barcode.slice(0, 4)} ${barcode.slice(4)}`;
  }
  // UPC-A format: X XXXXX XXXXX X
  if (barcode.length === 12) {
    return `${barcode.slice(0, 1)} ${barcode.slice(1, 6)} ${barcode.slice(6, 11)} ${barcode.slice(11)}`;
  }
  return barcode;
}
