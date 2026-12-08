import { getUncachableRevenueCatClient } from "./revenueCatClient";

import {
  listProjects,
  listApps,
  listProducts,
  createProduct,
  listEntitlements,
  createEntitlement,
  attachProductsToEntitlement,
  listOfferings,
  listPackages,
  createPackages,
  attachProductsToPackage,
  type App,
  type Product,
  type CreateProductData,
} from "@replit/revenuecat-sdk";

const PROJECT_NAME = "PurpleFlirt";

const VERIFIED_PRODUCT_IDENTIFIER = "verified_monthly";
const VERIFIED_PLAY_STORE_PRODUCT_IDENTIFIER = "verified_monthly:monthly";
const VERIFIED_PRODUCT_DISPLAY_NAME = "Verified Badge Monthly";
const VERIFIED_PRODUCT_USER_FACING_TITLE = "Get Verified";
const VERIFIED_PRODUCT_DURATION = "P1M";

const VERIFIED_ENTITLEMENT_IDENTIFIER = "verified";
const VERIFIED_ENTITLEMENT_DISPLAY_NAME = "Verified Badge";

const VERIFIED_PACKAGE_IDENTIFIER = "verified";
const VERIFIED_PACKAGE_DISPLAY_NAME = "Verified Badge";

const VERIFIED_PRODUCT_PRICES = [
  { amount_micros: 2990000, currency: "USD" },
  { amount_micros: 2790000, currency: "EUR" },
];

type TestStorePricesResponse = {
  object: string;
  prices: { amount_micros: number; currency: string }[];
};

async function addVerifiedProduct() {
  const client = await getUncachableRevenueCatClient();

  const { data: existingProjects, error: listProjectsError } = await listProjects({
    client,
    query: { limit: 20 },
  });
  if (listProjectsError) throw new Error("Failed to list projects");

  const project = existingProjects.items?.find((p) => p.name === PROJECT_NAME);
  if (!project) throw new Error("Project not found: " + PROJECT_NAME);
  console.log("Found project:", project.id);

  const { data: apps, error: listAppsError } = await listApps({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });
  if (listAppsError || !apps) throw new Error("Failed to list apps");

  const testStoreApp = apps.items.find((a) => a.type === "test_store");
  const appStoreApp = apps.items.find((a) => a.type === "app_store");
  const playStoreApp = apps.items.find((a) => a.type === "play_store");

  if (!testStoreApp) throw new Error("No test store app found");
  console.log("Test Store app:", testStoreApp.id);
  console.log("App Store app:", appStoreApp?.id ?? "N/A");
  console.log("Play Store app:", playStoreApp?.id ?? "N/A");

  const { data: existingProducts, error: listProductsError } = await listProducts({
    client,
    path: { project_id: project.id },
    query: { limit: 100 },
  });
  if (listProductsError) throw new Error("Failed to list products");

  const ensureProduct = async (
    targetApp: App,
    label: string,
    productIdentifier: string,
    isTestStore: boolean
  ): Promise<Product> => {
    const existing = existingProducts.items?.find(
      (p) => p.store_identifier === productIdentifier && p.app_id === targetApp.id
    );
    if (existing) {
      console.log(label + " verified product already exists:", existing.id);
      return existing;
    }

    const body: CreateProductData["body"] = {
      store_identifier: productIdentifier,
      app_id: targetApp.id,
      type: "subscription",
      display_name: VERIFIED_PRODUCT_DISPLAY_NAME,
    };

    if (isTestStore) {
      body.subscription = { duration: VERIFIED_PRODUCT_DURATION };
      body.title = VERIFIED_PRODUCT_USER_FACING_TITLE;
    }

    const { data: created, error } = await createProduct({
      client,
      path: { project_id: project.id },
      body,
    });
    if (error) throw new Error("Failed to create " + label + " verified product: " + JSON.stringify(error));
    console.log("Created " + label + " verified product:", created.id);
    return created;
  };

  const testProduct = await ensureProduct(testStoreApp, "Test Store", VERIFIED_PRODUCT_IDENTIFIER, true);

  const products = [testProduct];

  if (appStoreApp) {
    const appStoreProduct = await ensureProduct(appStoreApp, "App Store", VERIFIED_PRODUCT_IDENTIFIER, false);
    products.push(appStoreProduct);
  }
  if (playStoreApp) {
    const playStoreProduct = await ensureProduct(playStoreApp, "Play Store", VERIFIED_PLAY_STORE_PRODUCT_IDENTIFIER, false);
    products.push(playStoreProduct);
  }

  console.log("Adding test store prices for verified product:", testProduct.id);
  const { error: priceError } = await client.post<TestStorePricesResponse>({
    url: "/projects/{project_id}/products/{product_id}/test_store_prices",
    path: { project_id: project.id, product_id: testProduct.id },
    body: { prices: VERIFIED_PRODUCT_PRICES },
  });

  if (priceError) {
    if (priceError && typeof priceError === "object" && "type" in priceError && priceError["type"] === "resource_already_exists") {
      console.log("Test store prices already exist");
    } else {
      console.warn("Failed to add test store prices:", JSON.stringify(priceError));
    }
  } else {
    console.log("Added test store prices ($2.99/mo USD, €2.79/mo EUR)");
  }

  const { data: existingEntitlements, error: listEntError } = await listEntitlements({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });
  if (listEntError) throw new Error("Failed to list entitlements");

  let entitlement = existingEntitlements.items?.find((e) => e.lookup_key === VERIFIED_ENTITLEMENT_IDENTIFIER);
  if (entitlement) {
    console.log("Verified entitlement already exists:", entitlement.id);
  } else {
    const { data: newEnt, error } = await createEntitlement({
      client,
      path: { project_id: project.id },
      body: {
        lookup_key: VERIFIED_ENTITLEMENT_IDENTIFIER,
        display_name: VERIFIED_ENTITLEMENT_DISPLAY_NAME,
      },
    });
    if (error) throw new Error("Failed to create verified entitlement: " + JSON.stringify(error));
    console.log("Created verified entitlement:", newEnt.id);
    entitlement = newEnt;
  }

  const { error: attachEntError } = await attachProductsToEntitlement({
    client,
    path: { project_id: project.id, entitlement_id: entitlement.id },
    body: { product_ids: products.map((p) => p.id) },
  });
  if (attachEntError) {
    if (attachEntError.type === "unprocessable_entity_error") {
      console.log("Products already attached to verified entitlement");
    } else {
      throw new Error("Failed to attach products to entitlement: " + JSON.stringify(attachEntError));
    }
  } else {
    console.log("Attached products to verified entitlement");
  }

  const { data: existingOfferings, error: listOffError } = await listOfferings({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });
  if (listOffError) throw new Error("Failed to list offerings");

  const offering = existingOfferings.items?.find((o) => o.is_current);
  if (!offering) throw new Error("No current offering found");
  console.log("Found current offering:", offering.id, offering.lookup_key);

  const { data: existingPackages, error: listPkgError } = await listPackages({
    client,
    path: { project_id: project.id, offering_id: offering.id },
    query: { limit: 20 },
  });
  if (listPkgError) throw new Error("Failed to list packages");

  let pkg = existingPackages.items?.find((p) => p.lookup_key === VERIFIED_PACKAGE_IDENTIFIER);
  if (pkg) {
    console.log("Verified package already exists:", pkg.id);
  } else {
    const { data: newPkg, error } = await createPackages({
      client,
      path: { project_id: project.id, offering_id: offering.id },
      body: {
        lookup_key: VERIFIED_PACKAGE_IDENTIFIER,
        display_name: VERIFIED_PACKAGE_DISPLAY_NAME,
      },
    });
    if (error) throw new Error("Failed to create verified package: " + JSON.stringify(error));
    console.log("Created verified package:", newPkg.id);
    pkg = newPkg;
  }

  const { error: attachPkgError } = await attachProductsToPackage({
    client,
    path: { project_id: project.id, package_id: pkg.id },
    body: {
      products: products.map((p) => ({
        product_id: p.id,
        eligibility_criteria: "all" as const,
      })),
    },
  });
  if (attachPkgError) {
    if (attachPkgError.type === "unprocessable_entity_error") {
      console.log("Products already attached to verified package");
    } else {
      throw new Error("Failed to attach products to package: " + JSON.stringify(attachPkgError));
    }
  } else {
    console.log("Attached products to verified package");
  }

  console.log("\n====================");
  console.log("Verified product setup complete!");
  console.log("Product identifier:", VERIFIED_PRODUCT_IDENTIFIER);
  console.log("Entitlement:", VERIFIED_ENTITLEMENT_IDENTIFIER);
  console.log("Package:", VERIFIED_PACKAGE_IDENTIFIER);
  console.log("Price: $2.99/month");
  console.log("====================\n");
}

addVerifiedProduct().catch(console.error);
