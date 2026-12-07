import { prisma } from "./prisma";

export async function ensureFastFoodSeeded(): Promise<string> {
  const existing = await prisma.establishment.findFirst();
  if (existing) return existing.id;

  const est = await prisma.establishment.create({
    data: {
      name: "Smash & Tacos Express",
      currency: "TND",
      currencyDecimals: 3,
      fiscalStampMillimes: 1000,
      address: "Lac 2, Tunis",
      phone: "+216 71 960 300",
      taxId: "5512900/F/M/000",
    },
  });

  const owner = await prisma.user.create({
    data: {
      establishmentId: est.id,
      name: "Rami (Gérant)",
      role: "OWNER",
      pinCode: "1234",
    },
  });

  await prisma.user.create({
    data: {
      establishmentId: est.id,
      name: "Ines (Comptoir)",
      role: "CASHIER",
      pinCode: "0000",
    },
  });

  const catBurgers = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Burgers",
      nameAr: "برغر",
      nameEn: "Burgers",
      color: "#dc2626",
      sortOrder: 1,
      taxRateBps: 1300,
    },
  });

  const catTacos = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Tacos & Wraps",
      nameAr: "تاكوس وراب",
      nameEn: "Tacos & Wraps",
      color: "#ea580c",
      sortOrder: 2,
      taxRateBps: 1300,
    },
  });

  const catSides = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Frites & Snacks",
      nameAr: "بطاطا ومقبلات",
      nameEn: "Fries & Sides",
      color: "#ca8a04",
      sortOrder: 3,
      taxRateBps: 1300,
    },
  });

  const catDrinks = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Boissons",
      nameAr: "مشروبات",
      nameEn: "Drinks",
      color: "#0284c7",
      sortOrder: 4,
      taxRateBps: 1900,
    },
  });

  const doubleSmash = await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catBurgers.id,
      nameFr: "Double Smash Burger",
      nameAr: "دبل سماش برغر",
      nameEn: "Double Smash Burger",
      priceMillimes: 14500,
      taxRateBps: 1300,
      isComboEligible: true,
      comboUpgradeDelta: 5500,
      stockQuantity: 45,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catBurgers.id,
      nameFr: "Crispy Chicken Burger",
      nameAr: "برغر دجاج مقرمش",
      nameEn: "Crispy Chicken Burger",
      priceMillimes: 12900,
      taxRateBps: 1300,
      isComboEligible: true,
      comboUpgradeDelta: 5500,
      stockQuantity: 38,
    },
  });

  const tacosXl = await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catTacos.id,
      nameFr: "Tacos Lyonnais 2 Viandes",
      nameAr: "تاكوس لحمين",
      nameEn: "Double Meat Tacos",
      priceMillimes: 15500,
      taxRateBps: 1300,
      isComboEligible: true,
      comboUpgradeDelta: 5000,
      stockQuantity: 32,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catTacos.id,
      nameFr: "Wrap Tenders Spicy",
      nameAr: "راب دجاج حار",
      nameEn: "Spicy Tenders Wrap",
      priceMillimes: 10500,
      taxRateBps: 1300,
      isComboEligible: true,
      comboUpgradeDelta: 5000,
      stockQuantity: 40,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catSides.id,
      nameFr: "Frites Cheddar Bacon",
      nameAr: "بطاطا بالجبن",
      nameEn: "Cheese Fries",
      priceMillimes: 6500,
      taxRateBps: 1300,
      isComboEligible: false,
      stockQuantity: 60,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catSides.id,
      nameFr: "Nuggets x6",
      nameAr: "ناغتس 6 قطع",
      nameEn: "Nuggets x6",
      priceMillimes: 7500,
      taxRateBps: 1300,
      isComboEligible: false,
      stockQuantity: 50,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catDrinks.id,
      nameFr: "Soda Canette 33cl",
      nameAr: "مشروب غازي",
      nameEn: "Soda Can 33cl",
      priceMillimes: 3000,
      taxRateBps: 1900,
      isComboEligible: false,
      stockQuantity: 120,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catDrinks.id,
      nameFr: "Milkshake Vanille",
      nameAr: "ميلك شيك فانيليا",
      nameEn: "Vanilla Milkshake",
      priceMillimes: 7000,
      taxRateBps: 1900,
      isComboEligible: false,
      stockQuantity: 25,
    },
  });

  // 2 commandes démo (1 en préparation KDS, 1 prête)
  await prisma.order.create({
    data: {
      establishmentId: est.id,
      userId: owner.id,
      clientOrderId: "33333333-3333-4333-8333-333333333301",
      callNumber: 41,
      channel: "COUNTER",
      kdsStatus: "PREPARING",
      subtotalHtMillimes: 17699,
      taxMillimes: 2301,
      totalMillimes: 20000,
      items: {
        create: {
          productId: doubleSmash.id,
          productNameSnapshot: "Menu Double Smash Burger",
          isCombo: true,
          optionsSummary: "Frites + Cola · Sauce Algérienne",
          quantity: 1,
          unitPriceMillimes: 20000,
          taxRateBps: 1300,
          lineTotalMillimes: 20000,
        },
      },
      payments: {
        create: { method: "CASH", amountMillimes: 20000, tenderedMillimes: 20000 },
      },
    },
  });

  await prisma.order.create({
    data: {
      establishmentId: est.id,
      userId: owner.id,
      clientOrderId: "33333333-3333-4333-8333-333333333302",
      callNumber: 42,
      channel: "TAKEAWAY",
      kdsStatus: "TO_PREPARE",
      subtotalHtMillimes: 13717,
      taxMillimes: 1783,
      totalMillimes: 15500,
      items: {
        create: {
          productId: tacosXl.id,
          productNameSnapshot: "Tacos Lyonnais 2 Viandes",
          isCombo: false,
          optionsSummary: "Sans oignon · Sauce Harissa",
          quantity: 1,
          unitPriceMillimes: 15500,
          taxRateBps: 1300,
          lineTotalMillimes: 15500,
        },
      },
      payments: {
        create: { method: "CARD_TPE", amountMillimes: 15500 },
      },
    },
  });

  return est.id;
}
