export {};

type BusinessListItem = {
  id: number;
  name: string;
};

type BusinessLists = {
  suppliers: Array<BusinessListItem & { phone: string; address: string; email: string }>;
  expenseCategories: Array<BusinessListItem & {
    reasons: BusinessListItem[];
  }>;
  products: Array<BusinessListItem & { unit: string; unitPrice: number }>;
  services: Array<BusinessListItem & { unit: string; unitPrice: number }>;
  paymentMethods: Array<BusinessListItem & { isCash: number }>;
  paddyVarieties: BusinessListItem[];
  purchaseCategories: BusinessListItem[];
};

type Contacts = {
  suppliers: Array<BusinessListItem & { phone: string; address: string; email: string }>;
  customers: Array<BusinessListItem & { phone: string }>;
};

type CompanyProfile = {
  name: string;
  address: string;
  phone: string;
  email: string;
  logoDataUrl: string;
};

type Employee = {
  id: number;
  name: string;
  role: string;
  phone: string;
  address: string;
  email: string;
  startDate: string;
  monthlySalary: number;
  status: "active" | "inactive";
};

export type EmployeeDutyEntry = Employee & {
  dutyStartTime: string | null;
  dutyEndTime: string | null;
  isOnDuty: boolean;
};

export type EmployeeLedgerData = {
  employee: Employee;
  entries: Array<{
    date: string;
    type: string;
    details: string;
    reference: string;
    salaryAmount: number;
    paymentAmount: number;
    balance: number;
  }>;
  salaryAccrued: number;
  balance: number;
};

type SaveBusinessListInput = {
  listId: "suppliers" | "expenseCategories" | "products" | "services" | "paymentMethods";
  items: Array<{
    id?: number;
    name: string;
    phone?: string;
    address?: string;
    email?: string;
    unit?: string;
    unitPrice?: number;
    isCash?: boolean;
  }>;
};

type SaleInput = {
  customerName: string;
  saleDate: string;
  reference: string;
  notes: string;
  paymentMethodId?: number;
  amountReceived: number | "";
  items: Array<{
    type: "product" | "service";
    itemId: number;
    unitPrice: number;
    quantity: number;
  }>;
};

type PurchaseInput = {
  supplierId?: number;
  supplierName: string;
  category: string;
  purchaseDate: string;
  reference: string;
  notes: string;
  paymentMethodId?: number;
  amountPaid: number | "";
  items: Array<{
    productName: string;
    unitCost: number;
    quantity: number;
    description: string;
    attachments: Array<{ name: string; mimeType: string; dataBase64: string }>;
  }>;
};

type PaddyEntryInput = {
  supplierId: number;
  purchaseDate: string;
  reference: string;
  variety: string;
  quantity: number;
  unit: string;
  rate: number;
  amountReceived: number | "";
  paymentMethodId?: number;
  notes: string;
  packages: Array<{ category: string; quantity: number }>;
};

type ExpenseInput = {
  reasonId: number;
  expenseDate: string;
  amount: number;
  paymentMethodId: number;
  reference: string;
  notes: string;
};

type PaymentInput = {
  direction: "received" | "paid";
  partyName: string;
  amount: number;
  paymentMethodId: number;
  paymentDate: string;
  reference: string;
  notes: string;
};

type CashAccountFilter = number | "all";

type CashAccount = {
  id: number;
  name: string;
  isDefaultAccount: number;
  moneyIn: number;
  moneyOut: number;
  cashBalance: number;
};

type CashViewData = {
  accounts: CashAccount[];
  selectedAccountId: number | null;
  selectedAccountName: string;
  isAllAccounts: boolean;
  moneyIn: number;
  moneyOut: number;
  cashBalance: number;
  transactions: Array<{
    id: number;
    date: string;
    details: string;
    reference: string;
    direction: "in" | "out";
    amount: number;
    payment_method: string;
  }>;
};

type DayBookData = {
  date: string;
  moneyIn: number;
  moneyOut: number;
  transactions: Array<{
    type: string;
    details: string;
    date: string;
    amount: number;
    moneyIn: number;
    moneyOut: number;
    reference: string;
  }>;
};

type SalesOverview = {
  month: string;
  daysInMonth: number;
  dailySales: Array<{ day: number; amount: number }>;
  total: number;
};

type TransactionRegisterType = "sales" | "purchases" | "paddy" | "expenses";

type TransactionRegisterEntry = {
  id: number;
  date: string;
  party: string;
  details: string;
  reference: string;
  total: number;
  paid: number;
  balance: number;
};

type DashboardSummary = {
  totalSales: number;
  todaySales: number;
  netCash: number;
  seasonCash: number;
  selectedAccountId: number | null;
  selectedAccountName: string;
  isAllAccounts: boolean;
};

type LicenseStatus = {
  active: boolean;
  message: string;
  productCode: string;
  expiresAt: string | null;
  customer?: string;
};

type SaveResult = { id: number; total?: number };
type PurchaseSaveResult = {
  id: number;
  total: number;
  amountPaid: number;
  amountDue: number;
};

export type SupplierLedgerEntry = {
  date: string;
  type: string;
  details: string;
  reference: string;
  payableIncrease: number;
  payablePayment: number;
  payableBalance: number;
  receivableIncrease: number;
  receivablePayment: number;
  receivableBalance: number;
};

export type SupplierLedgerData = {
  supplier: { id: number; name: string; phone: string; address: string; email: string };
  entries: SupplierLedgerEntry[];
  payableBalance: number;
  receivableBalance: number;
};

export type CustomerLedgerData = {
  customer: { id: number; name: string; phone: string };
  entries: Array<{
    date: string;
    type: string;
    details: string;
    reference: string;
    saleAmount: number;
    paymentAmount: number;
    receivableBalance: number;
  }>;
  receivableBalance: number;
};

type ErpApi = {
  checkForUpdateAfterLogin(): Promise<void>;
  getLicenseStatus(): Promise<LicenseStatus>;
  activateLicense(licenseCode: string): Promise<{ ok: boolean; message?: string; status?: LicenseStatus }>;
  getBusinessLists(): Promise<BusinessLists>;
  getContacts(): Promise<Contacts>;
  saveContact(input: {
    id?: number;
    type: "supplier" | "customer";
    name: string;
    phone?: string;
    address?: string;
    email?: string;
  }): Promise<BusinessListItem & { phone: string; address?: string; email?: string }>;
  saveBusinessList(input: SaveBusinessListInput): Promise<BusinessLists>;
  getCompanyProfile(): Promise<CompanyProfile>;
  updateCompanyProfile(profile: CompanyProfile): Promise<CompanyProfile>;
  getSupplierLedger(supplierId: number): Promise<SupplierLedgerData>;
  getCustomerLedger(customerId: number): Promise<CustomerLedgerData>;
  getEmployeeLedger(employeeId: number): Promise<EmployeeLedgerData>;
  listEmployees(): Promise<EmployeeDutyEntry[]>;
  addEmployee(employee: Omit<Employee, "id">): Promise<Employee>;
  updateEmployeeDutySchedule(schedule: {
    employeeId: number;
    startTime: string;
    endTime: string;
  }): Promise<EmployeeDutyEntry>;
  createEmployeeSalaryPayment(payment: {
    employeeId: number;
    amount: number;
    paymentMethodId: number;
    paymentDate: string;
    reference: string;
    notes: string;
  }): Promise<SaveResult>;
  createSale(sale: SaleInput): Promise<SaveResult>;
  createPurchase(purchase: PurchaseInput): Promise<PurchaseSaveResult>;
  createPaddyEntry(entry: PaddyEntryInput): Promise<SaveResult>;
  createExpense(expense: ExpenseInput): Promise<SaveResult>;
  createPayment(payment: PaymentInput): Promise<SaveResult>;
  getCashView(accountFilter?: CashAccountFilter): Promise<CashViewData>;
  getDayBook(date: string): Promise<DayBookData>;
  getTransactionRegister(
    type: TransactionRegisterType,
    supplierId?: number,
    startDate?: string,
    endDate?: string,
    productId?: number,
    serviceId?: number,
    category?: string,
  ): Promise<TransactionRegisterEntry[]>;
  getSalesOverview(month?: string): Promise<SalesOverview>;
  getDashboardSummary(accountFilter?: CashAccountFilter): Promise<DashboardSummary>;
};

declare global {
  interface Window {
    erp?: ErpApi;
  }
}
