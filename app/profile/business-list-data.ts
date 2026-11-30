export type BusinessListDefinition = {
  id: string;
  title: string;
  detail: string;
  icon: string;
  itemLabel: string;
  items: string[];
};

export const businessLists: BusinessListDefinition[] = [
  {
    id: "suppliers",
    title: "Suppliers",
    detail: "Supplier names used for purchases and paddy entries.",
    icon: "♙",
    itemLabel: "Supplier",
    items: ["Temporary Supplier 1", "Temporary Supplier 2", "Temporary Supplier 3"],
  },
  {
    id: "expense-categories",
    title: "Expense categories",
    detail: "Categories and reasons available when recording expenses.",
    icon: "▤",
    itemLabel: "Category",
    items: ["Inventory & supplies", "Transport", "Utilities", "Wages & labor", "Maintenance", "Other"],
  },
  {
    id: "products",
    title: "Product list",
    detail: "Products available for sales and purchase records.",
    icon: "□",
    itemLabel: "Product",
    items: ["Sample Rice (25 kg bag)", "Sample Rice (50 kg bag)", "Sample Rice Bran"],
  },
  {
    id: "services",
    title: "Services & service products",
    detail: "Services and related service items used in sales.",
    icon: "◇",
    itemLabel: "Service",
    items: ["Sample Paddy Milling", "Sample Local Delivery", "Sample Storage"],
  },
  {
    id: "payment-methods",
    title: "Payment methods",
    detail: "Each payment method is tracked as its own account for cash balances and reports.",
    icon: "৳",
    itemLabel: "Payment method",
    items: ["Cash", "Bank transfer", "Mobile banking", "Cheque"],
  },
];
