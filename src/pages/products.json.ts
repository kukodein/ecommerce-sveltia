import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { getImage } from "astro:assets";
import { getVariantKeyFromVariant } from "@/lib/variants";

export interface ProductsJsonVariant {
  variantKey: string;
  price: number;
  image?: string;
}

export interface ProductsJsonItem {
  slug: string;
  name: string;
  price: number | null;
  image: string;
  hasVariants: boolean;
  variants: ProductsJsonVariant[];
}

export const GET: APIRoute = async () => {
  const products = await getCollection("products", ({ data }) => !data.draft);

  const payload: ProductsJsonItem[] = await Promise.all(
    products.map(async (product) => {
      const mainRaw = product.data.gallery[0];
      let mainImageSrc = "";
      if (mainRaw) {
        const opt = await getImage({
          src: mainRaw,
          width: 240,
          height: 240,
          format: "webp",
        });
        mainImageSrc = opt.src;
      }

      const hasVariants =
        Array.isArray(product.data.variants) &&
        product.data.variants.length > 0 &&
        Array.isArray(product.data.attributes) &&
        product.data.attributes.length > 0;

      const variants: ProductsJsonVariant[] = [];
      if (hasVariants && product.data.variants && product.data.attributes) {
        for (const v of product.data.variants) {
          let variantImgSrc: string | undefined;
          if (v.image) {
            const optVar = await getImage({
              src: v.image,
              width: 240,
              height: 240,
              format: "webp",
            });
            variantImgSrc = optVar.src;
          }
          variants.push({
            variantKey: getVariantKeyFromVariant(product.data.attributes, v),
            price: v.price,
            ...(variantImgSrc ? { image: variantImgSrc } : {}),
          });
        }
      }

      return {
        slug: product.id,
        name: product.data.name,
        price: hasVariants ? null : (product.data.price ?? 0),
        image: mainImageSrc,
        hasVariants,
        variants,
      };
    })
  );

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};
