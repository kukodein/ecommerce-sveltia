import { defineCollection, reference, z, type ImageFunction } from "astro:content";
import { glob } from "astro/loaders";

/**
 * Helper agar path dari Sveltia CMS (`/src/assets/uploads/...`) maupun path relatif
 * (`../../assets/uploads/...`) keduanya kompatibel dengan `astro:assets` `image()`.
 */
const cmsImage = (image: ImageFunction) =>
  z.preprocess((val) => {
    if (typeof val === "string" && val.startsWith("/src/assets/")) {
      return val.replace(/^\/src\/assets\//, "../../assets/");
    }
    return val;
  }, image());

const categories = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/categories" }),
  schema: ({ image }) =>
    z.object({
      name: z.string().min(1, "Nama kategori wajib diisi"),
      image: cmsImage(image).optional(),
      description: z.string().optional(),
    }),
});

const pages = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string().min(1, "Judul halaman wajib diisi"),
    updatedAt: z.coerce.date(),
    description: z.string().optional(),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/products" }),
  schema: ({ image }) =>
    z
      .object({
        name: z.string().min(1, "Nama produk wajib diisi"),
        category: reference("categories"),
        price: z.number().int().min(0).optional(),
        gallery: z
          .array(cmsImage(image))
          .min(1, "Produk wajib memiliki minimal 1 gambar di gallery"),
        attributes: z
          .array(
            z.object({
              name: z.string().min(1, "Nama atribut tidak boleh kosong"),
              values: z
                .array(z.string().min(1))
                .min(1, "Setiap atribut wajib memiliki minimal 1 nilai opsi"),
            })
          )
          .optional(),
        variants: z
          .array(
            z.object({
              options: z.array(
                z.object({
                  attribute: z.string().min(1),
                  value: z.string().min(1),
                })
              ),
              price: z.number().int().min(0, "Harga variasi tidak boleh negatif"),
              image: cmsImage(image).optional(),
            })
          )
          .optional(),
        draft: z.boolean().default(false),
        publishedAt: z.coerce.date(),
      })
      .superRefine((data, ctx) => {
        const hasVariants = Array.isArray(data.variants) && data.variants.length > 0;
        const hasAttributes =
          Array.isArray(data.attributes) && data.attributes.length > 0;
        const hasBasePrice = typeof data.price === "number";

        // Aturan 1: price ada ATAU variants ada (tidak boleh keduanya kosong)
        if (!hasBasePrice && !hasVariants) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["price"],
            message: `Produk "${data.name}": wajib mengisi 'price' (untuk produk tanpa variasi) atau 'variants' (untuk produk bervariasi).`,
          });
        }

        // Aturan 2: Bila variants ada, attributes wajib ada
        if (hasVariants && !hasAttributes) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["attributes"],
            message: `Produk "${data.name}": memiliki daftar 'variants' tetapi 'attributes' belum didefinisikan.`,
          });
          return;
        }

        if (hasVariants && hasAttributes && data.attributes && data.variants) {
          const attrMap = new Map<string, Set<string>>();
          for (const attr of data.attributes) {
            if (attrMap.has(attr.name)) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["attributes"],
                message: `Produk "${data.name}": terdapat nama atribut duplikat "${attr.name}".`,
              });
            }
            attrMap.set(attr.name, new Set(attr.values));
          }

          const expectedAttrNames = Array.from(attrMap.keys());
          const seenCombinations = new Set<string>();

          data.variants.forEach((variant, vIdx) => {
            const optionAttrs = new Map<string, string>();

            // Cek setiap opsi dalam varian
            for (const opt of variant.options) {
              if (!attrMap.has(opt.attribute)) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["variants", vIdx, "options"],
                  message: `Produk "${data.name}" (varian #${
                    vIdx + 1
                  }): atribut "${opt.attribute}" tidak terdaftar pada daftar attributes (${expectedAttrNames.join(
                    ", "
                  )}).`,
                });
                continue;
              }

              if (optionAttrs.has(opt.attribute)) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["variants", vIdx, "options"],
                  message: `Produk "${data.name}" (varian #${
                    vIdx + 1
                  }): atribut "${opt.attribute}" disebut lebih dari satu kali dalam satu kombinasi.`,
                });
                continue;
              }

              const allowedValues = attrMap.get(opt.attribute)!;
              if (!allowedValues.has(opt.value)) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["variants", vIdx, "options"],
                  message: `Produk "${data.name}" (varian #${
                    vIdx + 1
                  }): nilai "${opt.value}" untuk atribut "${
                    opt.attribute
                  }" tidak terdaftar di attributes. Nilai yang diizinkan: [${Array.from(
                    allowedValues
                  ).join(", ")}].`,
                });
              }

              optionAttrs.set(opt.attribute, opt.value);
            }

            // Aturan 3: Pastikan memuat tepat satu nilai untuk setiap atribut
            for (const expectedAttr of expectedAttrNames) {
              if (!optionAttrs.has(expectedAttr)) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["variants", vIdx, "options"],
                  message: `Produk "${data.name}" (varian #${
                    vIdx + 1
                  }): kombinasi belum mencantumkan nilai untuk atribut "${expectedAttr}".`,
                });
              }
            }

            // Aturan 4: Tidak ada kombinasi duplikat
            if (optionAttrs.size === expectedAttrNames.length) {
              const comboKey = expectedAttrNames
                .map((attrName) => `${attrName}=${optionAttrs.get(attrName)}`)
                .join("|");
              if (seenCombinations.has(comboKey)) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["variants", vIdx],
                  message: `Produk "${data.name}" (varian #${
                    vIdx + 1
                  }): kombinasi duplikat "${comboKey}".`,
                });
              } else {
                seenCombinations.add(comboKey);
              }
            }
          });
        }
      }),
});

const generalSettings = defineCollection({
  loader: glob({ pattern: "general.json", base: "./src/content/settings" }),
  schema: ({ image }) =>
    z.object({
      siteName: z.string().min(1),
      logo: cmsImage(image).optional(),
      logoDark: cmsImage(image).optional(),
      headerMenu: z.array(
        z.object({
          label: z.string().min(1),
          url: z.string().min(1),
        })
      ),
      footerMenu: z
        .array(
          z.object({
            label: z.string().min(1),
            url: z.string().min(1),
          })
        )
        .optional(),
      whatsappNumber: z.string().min(6),
      accentColor: z.string().default("#15803D"),
    }),
});

const homeSettings = defineCollection({
  loader: glob({ pattern: "home.json", base: "./src/content/settings" }),
  schema: ({ image }) =>
    z.object({
      hero: z.object({
        title: z.string().min(1),
        subtitle: z.string().optional(),
        image: cmsImage(image).optional(),
        ctaLabel: z.string().optional(),
        ctaUrl: z.string().optional(),
      }),
      featuredCategories: z.array(reference("categories")).optional(),
      featuredProductsTitle: z.string().default("Produk Pilihan"),
      featuredProducts: z.array(reference("products")).optional(),
      showLatest: z.boolean().default(true),
      latestCount: z.number().int().min(1).default(8),
      highlights: z
        .array(
          z.object({
            title: z.string().min(1),
            text: z.string().min(1),
          })
        )
        .max(4)
        .optional(),
    }),
});

export const collections = {
  products,
  categories,
  pages,
  generalSettings,
  homeSettings,
};
