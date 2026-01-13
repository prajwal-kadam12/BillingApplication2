import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  X, Check, ChevronsUpDown, Search, HelpCircle, Settings, Plus, Trash2,
  PlusCircle, Info, Package, Layers, Hash, Percent, ShoppingCart, CreditCard,
  Coins, Layout, FileText, Wallet, ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface Unit {
  id: string;
  name: string;
  uqc: string;
}

interface TaxRate {
  id: string;
  name: string;
  rate: number;
  label: string;
}

const itemSchema = z.object({
  type: z.enum(["goods", "service"]),
  name: z.string().min(1, "Item Name is required"),
  unit: z.string().optional(),
  hsnSac: z.string().optional(),
  taxPreference: z.string().default("taxable"),
  exemptionReason: z.string().optional(),
  sellable: z.boolean().default(true),
  sellingPrice: z.string().optional(),
  salesAccount: z.string().default("sales"),
  salesDescription: z.string().optional(),
  purchasable: z.boolean().default(true),
  costPrice: z.string().optional(),
  purchaseAccount: z.string().default("cost_of_goods"),
  purchaseDescription: z.string().optional(),
  preferredVendor: z.string().optional(),
  intraStateTaxRate: z.string().default("gst18"),
  interStateTaxRate: z.string().default("igst18"),
});

type ItemFormValues = z.infer<typeof itemSchema>;

const taxPreferences = [
  { label: "Taxable", value: "taxable" },
  { label: "Non-Taxable", value: "non_taxable" },
  { label: "Out of Scope", value: "out_of_scope" },
  { label: "Non-GST Supply", value: "non_gst" },
];

const exemptionReasons = [
  { label: "Exempt under section 10", value: "section_10" },
  { label: "Exempt under section 11", value: "section_11" },
  { label: "Exempt supply under notification", value: "notification" },
  { label: "Other exemption", value: "other" },
];

// Hierarchical account structure
const ACCOUNT_HIERARCHY = [
  {
    category: "Other Current Asset",
    accounts: [
      { label: "Advance Tax", value: "advance_tax" },
      { label: "Employee Advance", value: "employee_advance" },
      {
        label: "Input Tax Credits", value: "input_tax_credits", children: [
          { label: "Input CGST", value: "input_cgst" },
          { label: "Input IGST", value: "input_igst" },
          { label: "Input SGST", value: "input_sgst" },
        ]
      },
      { label: "Prepaid Expenses", value: "prepaid_expenses" },
      { label: "Reverse Charge Tax Input but not due", value: "reverse_charge_input" },
      { label: "TDS Receivable", value: "tds_receivable" },
    ]
  },
  {
    category: "Fixed Asset",
    accounts: [
      { label: "Furniture and Equipment", value: "furniture_equipment" },
    ]
  },
  {
    category: "Other Current Liability",
    accounts: [
      { label: "Employee Reimbursements", value: "employee_reimbursements" },
      {
        label: "GST Payable", value: "gst_payable", children: [
          { label: "Output CGST", value: "output_cgst" },
          { label: "Output IGST", value: "output_igst" },
          { label: "Output SGST", value: "output_sgst" },
        ]
      },
      { label: "Opening Balance Adjustments", value: "opening_balance_adjustments" },
      { label: "Tax Payable", value: "tax_payable" },
      { label: "TDS Payable", value: "tds_payable" },
      { label: "Unearned Revenue", value: "unearned_revenue" },
    ]
  },
  {
    category: "Income",
    accounts: [
      { label: "Discount", value: "discount" },
      { label: "General Income", value: "general_income" },
      { label: "Interest Income", value: "interest_income" },
      { label: "Late Fee Income", value: "late_fee_income" },
      { label: "Other Charges", value: "other_charges" },
      { label: "Sales", value: "sales" },
      { label: "Shipping Charge", value: "shipping_charge" },
    ]
  },
  {
    category: "Cost of Goods Sold",
    accounts: [
      { label: "Cost of Goods Sold", value: "cost_of_goods" },
      { label: "Job Costing", value: "job_costing" },
      { label: "Materials", value: "materials" },
      { label: "Subcontractor", value: "subcontractor" },
    ]
  },
  {
    category: "Expense",
    accounts: [
      { label: "Advertising And Marketing", value: "advertising_marketing" },
      { label: "Automobile Expense", value: "automobile_expense" },
      { label: "Bank Fees and Charges", value: "bank_fees" },
      { label: "Consultant Expense", value: "consultant_expense" },
      { label: "Office Supplies", value: "office_supplies" },
      { label: "Rent Expense", value: "rent_expense" },
      { label: "Travel Expense", value: "travel_expense" },
    ]
  }
];

// Flatten accounts for search
const flattenAccounts = () => {
  const flat: { label: string; value: string; category: string; indent: number }[] = [];
  ACCOUNT_HIERARCHY.forEach(cat => {
    cat.accounts.forEach(acc => {
      flat.push({ label: acc.label, value: acc.value, category: cat.category, indent: 0 });
      if ('children' in acc && acc.children) {
        acc.children.forEach((child: any) => {
          flat.push({ label: child.label, value: child.value, category: cat.category, indent: 1 });
        });
      }
    });
  });
  return flat;
};

const ALL_ACCOUNTS = flattenAccounts();

export default function ProductCreate() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  // Determine return path based on where user came from
  const returnPath = location.includes('/items') ? '/items' : '/items';

  const [unitOpen, setUnitOpen] = useState(false);
  const [showConfigureUnits, setShowConfigureUnits] = useState(false);
  const [salesAccountOpen, setSalesAccountOpen] = useState(false);
  const [purchaseAccountOpen, setPurchaseAccountOpen] = useState(false);
  const [intraStateTaxOpen, setIntraStateTaxOpen] = useState(false);
  const [interStateTaxOpen, setInterStateTaxOpen] = useState(false);
  const [newUnitName, setNewUnitName] = useState("");
  const [newUnitUqc, setNewUnitUqc] = useState("");
  const [vendors, setVendors] = useState<{ label: string; value: string }[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(true);

  // Fetch units from API
  const { data: unitsData, refetch: refetchUnits } = useQuery<{ success: boolean; data: Unit[] }>({
    queryKey: ['/api/units'],
  });
  const units = unitsData?.data || [];

  // Fetch tax rates from API
  const { data: taxRatesData } = useQuery<{ success: boolean; data: TaxRate[] }>({
    queryKey: ['/api/taxRates'],
  });
  const taxRates = taxRatesData?.data || [];

  // Separate GST and IGST rates
  const gstRates = taxRates.filter(t => t.name.startsWith('GST') || t.name === 'Exempt');
  const igstRates = taxRates.filter(t => t.name.startsWith('IGST') || t.name === 'Exempt');

  // Create unit mutation
  const createUnitMutation = useMutation({
    mutationFn: async (unit: { name: string; uqc: string }) => {
      return apiRequest('POST', '/api/units', unit);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units'] });
      setNewUnitName("");
      setNewUnitUqc("");
      toast({ title: "Unit created successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create unit",
        description: error.message || "Please try again",
        variant: "destructive"
      });
    },
  });

  // Delete unit mutation
  const deleteUnitMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/units/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units'] });
      toast({ title: "Unit deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete unit", variant: "destructive" });
    },
  });

  // Fetch vendors from API
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const response = await fetch('/api/vendors');
        if (response.ok) {
          const result = await response.json();
          const vendorOptions = result.data.map((vendor: any) => ({
            label: vendor.displayName || vendor.companyName || `${vendor.firstName} ${vendor.lastName}`.trim(),
            value: vendor.id,
          }));
          setVendors(vendorOptions);
        }
      } catch (error) {
        console.error('Failed to fetch vendors:', error);
      } finally {
        setVendorsLoading(false);
      }
    };
    fetchVendors();
  }, []);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      type: "goods",
      name: "",
      taxPreference: "taxable",
      sellable: true,
      purchasable: true,
      salesAccount: "sales",
      purchaseAccount: "cost_of_goods",
      intraStateTaxRate: "GST18",
      interStateTaxRate: "IGST18",
    },
  });

  const itemType = form.watch("type");
  const taxPreference = form.watch("taxPreference");
  const sellable = form.watch("sellable");
  const purchasable = form.watch("purchasable");

  const onSubmit = async (data: ItemFormValues) => {
    try {
      const itemData = {
        name: data.name,
        type: data.type,
        hsnSac: data.hsnSac || "",
        usageUnit: data.unit || "",
        rate: data.sellingPrice || "0.00",
        purchaseRate: data.costPrice || "0.00",
        description: data.salesDescription || "",
        purchaseDescription: data.purchaseDescription || "",
        taxPreference: data.taxPreference,
        intraStateTax: data.intraStateTaxRate,
        interStateTax: data.interStateTaxRate,
        salesAccount: data.salesAccount,
        purchaseAccount: data.purchaseAccount,
      };

      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemData),
      });

      if (response.ok) {
        queryClient.invalidateQueries({ queryKey: ['/api/items'] });
        toast({
          title: "Item Created",
          description: "The item has been successfully added.",
        });
        setLocation(returnPath);
      } else {
        throw new Error("Failed to create item");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create item. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAddUnit = () => {
    if (!newUnitName.trim() || !newUnitUqc.trim()) {
      toast({ title: "Both Unit name and UQC code are required", variant: "destructive" });
      return;
    }
    createUnitMutation.mutate({ name: newUnitName, uqc: newUnitUqc });
  };

  const getAccountLabel = (value: string) => {
    const acc = ALL_ACCOUNTS.find(a => a.value === value);
    return acc?.label || value;
  };

  const getTaxRateLabel = (value: string) => {
    const tax = taxRates.find(t => t.name === value);
    return tax?.label || value;
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50/50 overflow-hidden animate-in slide-in-from-right duration-300">
      <div className="flex items-center justify-between px-8 py-5 bg-white border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg">
            <PlusCircle className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">New Item</h1>
            <p className="text-xs text-slate-500 font-medium">Create a new product or service for your inventory</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation(returnPath)}
          className="h-10 w-10 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          data-testid="button-close-form"
        >
          <X className="h-6 w-6" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* General Information Card */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-200 flex items-center gap-2">
                  <Info className="h-5 w-5 text-blue-500" />
                  <h3 className="font-semibold text-slate-800">General Information</h3>
                </div>
                <div className="p-6 space-y-6">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-12">
                        <div className="text-slate-600 min-w-[120px] flex items-center gap-2 text-sm font-semibold">
                          <Layout className="h-4 w-4 text-blue-500" />
                          Type
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-slate-400 cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Select whether this is a physical product (Goods) or a service</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex gap-8"
                          >
                            <div className="flex items-center space-x-3 group">
                              <RadioGroupItem value="goods" id="goods" className="border-blue-600 text-blue-600 w-5 h-5" data-testid="radio-goods" />
                              <Label htmlFor="goods" className="font-medium text-slate-700 cursor-pointer group-hover:text-blue-600 transition-colors">Goods</Label>
                            </div>
                            <div className="flex items-center space-x-3 group">
                              <RadioGroupItem value="service" id="service" className="border-blue-600 text-blue-600 w-5 h-5" data-testid="radio-service" />
                              <Label htmlFor="service" className="font-medium text-slate-700 cursor-pointer group-hover:text-blue-600 transition-colors">Service</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                          <Package className="h-4 w-4 text-blue-500" />
                          Name<span className="text-red-500">*</span>
                        </FormLabel>
                        <div>
                          <FormControl>
                            <Input {...field} placeholder="Enter item name" className="bg-white border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" autoFocus data-testid="input-item-name" />
                          </FormControl>
                          <FormMessage className="text-xs" />
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-8">
                    <FormField
                      control={form.control}
                      name="unit"
                      render={({ field }) => (
                        <FormItem className="grid grid-cols-[140px_1fr] items-center gap-4">
                          <div className="text-slate-700 flex items-center gap-2 text-sm font-semibold">
                            <Layers className="h-4 w-4 text-cyan-500" />
                            Unit
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <HelpCircle className="h-3.5 w-3.5 text-slate-400 cursor-help" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Select the unit of measurement for this item</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          <div className="relative">
                            <Popover open={unitOpen} onOpenChange={setUnitOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    className={cn(
                                      "w-full justify-between font-medium bg-white border-slate-200 hover:border-slate-300 transition-colors",
                                      !field.value && "text-slate-400"
                                    )}
                                    data-testid="select-unit"
                                  >
                                    {field.value
                                      ? units.find((u) => u.name === field.value)
                                        ? `${field.value} (${units.find((u) => u.name === field.value)?.uqc || ''})`
                                        : field.value
                                      : "Select unit..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[300px] p-0 shadow-lg border-slate-200" align="start">
                                <Command className="rounded-xl">
                                  <CommandInput placeholder="Search units..." className="border-none focus:ring-0" />
                                  <CommandList className="max-h-[300px]">
                                    <CommandEmpty className="py-4 text-sm text-slate-500 text-center">No unit found.</CommandEmpty>
                                    <CommandGroup>
                                      {units.map((unit) => (
                                        <CommandItem
                                          value={`${unit.name} (${unit.uqc})`}
                                          key={unit.id}
                                          onSelect={() => {
                                            form.setValue("unit", unit.name);
                                            setUnitOpen(false);
                                          }}
                                          className="flex items-center justify-between py-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
                                          data-testid={`unit-option-${unit.name}`}
                                        >
                                          <div className="flex items-center">
                                            <Check
                                              className={cn(
                                                "mr-2 h-4 w-4 text-blue-600",
                                                unit.name === field.value ? "opacity-100" : "opacity-0"
                                              )}
                                            />
                                            {unit.name}
                                          </div>
                                          <span className="text-xs text-slate-400 font-mono">{unit.uqc}</span>
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                    <CommandSeparator />
                                    <CommandGroup>
                                      <CommandItem
                                        className="text-blue-600 font-medium py-3 cursor-pointer hover:bg-blue-50"
                                        onSelect={() => {
                                          setUnitOpen(false);
                                          setShowConfigureUnits(true);
                                        }}
                                        data-testid="button-configure-units"
                                      >
                                        <Settings className="mr-2 h-4 w-4" />
                                        Configure Units
                                      </CommandItem>
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hsnSac"
                      render={({ field }) => (
                        <FormItem className="grid grid-cols-[140px_1fr] items-center gap-4">
                          <label className="text-slate-700 text-sm font-semibold flex items-center gap-2">
                            <Hash className="h-4 w-4 text-blue-500" />
                            {itemType === "goods" ? "HSN Code" : "SAC"}
                          </label>
                          <div className="relative group">
                            <FormControl>
                              <Input {...field} placeholder={itemType === "goods" ? "Enter HSN" : "Enter SAC"} className="bg-white border-slate-200 focus:border-blue-500 pr-10 transition-all" data-testid="input-hsn-sac" />
                            </FormControl>
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors cursor-pointer" />
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Tax Details Card */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-200 flex items-center gap-2">
                  <Percent className="h-5 w-5 text-amber-500" />
                  <h3 className="font-semibold text-slate-800">Tax Information</h3>
                </div>
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-8">
                    <FormField
                      control={form.control}
                      name="taxPreference"
                      render={({ field }) => (
                        <FormItem className="grid grid-cols-[140px_1fr] items-center gap-4">
                          <FormLabel className="text-slate-700 font-semibold">
                            Tax Preference<span className="text-red-500">*</span>
                          </FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-white border-slate-200 font-medium" data-testid="select-tax-preference">
                                <SelectValue placeholder="Select preference" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl">
                              {taxPreferences.map((pref) => (
                                <SelectItem key={pref.value} value={pref.value} className="py-2 cursor-pointer">
                                  {pref.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    {taxPreference === "non_gst" && (
                      <FormField
                        control={form.control}
                        name="exemptionReason"
                        render={({ field }) => (
                          <FormItem className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <FormLabel className="text-slate-700 font-semibold">
                              Exemption<span className="text-red-500">*</span>
                            </FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-white border-slate-200 font-medium">
                                  <SelectValue placeholder="Reason" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="rounded-xl">
                                {exemptionReasons.map((reason) => (
                                  <SelectItem key={reason.value} value={reason.value} className="py-2">
                                    {reason.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 mb-4">
                      <Settings className="h-4 w-4 text-slate-400" />
                      <span className="text-sm font-bold text-slate-600 tracking-tight uppercase">Default Tax Rates</span>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <FormField
                        control={form.control}
                        name="intraStateTaxRate"
                        render={({ field }) => (
                          <FormItem className="space-y-2">
                            <FormLabel className="text-slate-500 text-xs font-bold uppercase tracking-wider">Intra State Tax (GST)</FormLabel>
                            <Popover open={intraStateTaxOpen} onOpenChange={setIntraStateTaxOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    className="w-full justify-between font-semibold bg-white border-slate-200 hover:border-blue-200 transition-all text-blue-700"
                                    data-testid="select-intra-state-tax"
                                  >
                                    {getTaxRateLabel(field.value)}
                                    <Search className="ml-2 h-4 w-4 shrink-0 opacity-40" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[300px] p-0 shadow-xl rounded-xl border-slate-200" align="start">
                                <Command>
                                  <CommandInput placeholder="Search tax rates..." className="border-none focus:ring-0" />
                                  <CommandList className="max-h-[300px]">
                                    <CommandEmpty>No tax rate found.</CommandEmpty>
                                    <CommandGroup>
                                      {gstRates.map((tax) => (
                                        <CommandItem
                                          key={tax.id}
                                          value={tax.label}
                                          onSelect={() => {
                                            form.setValue("intraStateTaxRate", tax.name);
                                            setIntraStateTaxOpen(false);
                                          }}
                                          className="py-2.5 cursor-pointer"
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4 text-blue-600",
                                              tax.name === field.value ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          <span className="font-medium text-slate-700">{tax.label}</span>
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="interStateTaxRate"
                        render={({ field }) => (
                          <FormItem className="space-y-2">
                            <FormLabel className="text-slate-500 text-xs font-bold uppercase tracking-wider">Inter State Tax (IGST)</FormLabel>
                            <Popover open={interStateTaxOpen} onOpenChange={setInterStateTaxOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    className="w-full justify-between font-semibold bg-white border-slate-200 hover:border-orange-200 transition-all text-orange-700"
                                    data-testid="select-inter-state-tax"
                                  >
                                    {getTaxRateLabel(field.value)}
                                    <Search className="ml-2 h-4 w-4 shrink-0 opacity-40" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[300px] p-0 shadow-xl rounded-xl border-slate-200" align="start">
                                <Command>
                                  <CommandInput placeholder="Search tax rates..." className="border-none focus:ring-0" />
                                  <CommandList className="max-h-[300px]">
                                    <CommandEmpty>No tax rate found.</CommandEmpty>
                                    <CommandGroup>
                                      {igstRates.map((tax) => (
                                        <CommandItem
                                          key={tax.id}
                                          value={tax.label}
                                          onSelect={() => {
                                            form.setValue("interStateTaxRate", tax.name);
                                            setInterStateTaxOpen(false);
                                          }}
                                          className="py-2.5 cursor-pointer"
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4 text-orange-600",
                                              tax.name === field.value ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          <span className="font-medium text-slate-700">{tax.label}</span>
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8">
                {/* Sales Card */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 bg-rose-50/50 border-b border-rose-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5 text-rose-500" />
                      <h3 className="font-semibold text-slate-800">Sales</h3>
                    </div>
                    <FormField
                      control={form.control}
                      name="sellable"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="border-rose-300 data-[state=checked]:bg-rose-500 data-[state=checked]:border-rose-500"
                              data-testid="checkbox-sellable"
                            />
                          </FormControl>
                          <Label className="font-bold text-xs text-rose-600 uppercase tracking-tight">Sellable</Label>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className={cn("p-6 space-y-6 transition-opacity duration-300", !sellable && "opacity-40 animate-pulse pointer-events-none")}>
                    <FormField
                      control={form.control}
                      name="sellingPrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                            <Coins className="h-4 w-4 text-rose-500" />
                            Selling Price<span className="text-red-500">*</span>
                          </FormLabel>
                          <div className="flex group">
                            <span className="bg-slate-50 border border-r-0 border-slate-200 rounded-l-xl px-4 py-2.5 text-xs font-bold text-slate-400 group-focus-within:border-rose-200 transition-colors">INR</span>
                            <FormControl>
                              <Input {...field} placeholder="0.00" className="rounded-l-none rounded-r-xl bg-white border-slate-200 focus:border-rose-500 focus:ring-rose-500 transition-all font-medium text-lg" data-testid="input-selling-price" />
                            </FormControl>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="salesAccount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                            <Wallet className="h-4 w-4 text-rose-500" />
                            Account<span className="text-red-500">*</span>
                          </FormLabel>
                          <Popover open={salesAccountOpen} onOpenChange={setSalesAccountOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  className="w-full justify-between font-medium bg-white border-slate-200 hover:border-rose-200 transition-all text-slate-700"
                                  data-testid="select-sales-account"
                                >
                                  {getAccountLabel(field.value)}
                                  <Search className="ml-2 h-4 w-4 shrink-0 opacity-30" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[350px] p-0 shadow-2xl rounded-xl border-slate-200" align="start">
                              <Command>
                                <CommandInput placeholder="Search accounts..." className="border-none focus:ring-0" />
                                <CommandList className="max-h-[350px]">
                                  <CommandEmpty>No account found.</CommandEmpty>
                                  {ACCOUNT_HIERARCHY.map((category) => (
                                    <CommandGroup key={category.category} heading={category.category} className="px-2">
                                      {category.accounts.map((acc) => (
                                        <div key={acc.value}>
                                          <CommandItem
                                            value={acc.label}
                                            onSelect={() => {
                                              form.setValue("salesAccount", acc.value);
                                              setSalesAccountOpen(false);
                                            }}
                                            className="px-4 py-2 cursor-pointer"
                                          >
                                            <Check className={cn("mr-2 h-4 w-4 text-rose-500", acc.value === field.value ? "opacity-100" : "opacity-0")} />
                                            {acc.label}
                                          </CommandItem>
                                          {'children' in acc && acc.children && acc.children.map((child: any) => (
                                            <CommandItem
                                              key={child.value}
                                              value={child.label}
                                              onSelect={() => {
                                                form.setValue("salesAccount", child.value);
                                                setSalesAccountOpen(false);
                                              }}
                                              className="pl-8 py-2 cursor-pointer opacity-70 hover:opacity-100"
                                            >
                                              <ArrowRight className="mr-2 h-3 w-3 text-slate-300" />
                                              {child.label}
                                            </CommandItem>
                                          ))}
                                        </div>
                                      ))}
                                    </CommandGroup>
                                  ))}
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="salesDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                            <FileText className="h-4 w-4 text-rose-400" />
                            Description
                          </FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Visible on invoices" className="bg-white min-h-[100px] border-slate-200 focus:border-rose-500 focus:ring-rose-500 rounded-xl resize-none" data-testid="textarea-sales-description" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Purchase Card */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 bg-orange-50/50 border-b border-orange-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5 text-orange-500" />
                      <h3 className="font-semibold text-slate-800">Purchase</h3>
                    </div>
                    <FormField
                      control={form.control}
                      name="purchasable"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="border-orange-300 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                              data-testid="checkbox-purchasable"
                            />
                          </FormControl>
                          <Label className="font-bold text-xs text-orange-600 uppercase tracking-tight">Purchasable</Label>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className={cn("p-6 space-y-6 transition-opacity duration-300", !purchasable && "opacity-40 animate-pulse pointer-events-none")}>
                    <FormField
                      control={form.control}
                      name="costPrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                            <Coins className="h-4 w-4 text-orange-500" />
                            Cost Price<span className="text-red-500">*</span>
                          </FormLabel>
                          <div className="flex group">
                            <span className="bg-slate-50 border border-r-0 border-slate-200 rounded-l-xl px-4 py-2.5 text-xs font-bold text-slate-400 group-focus-within:border-orange-200 transition-colors">INR</span>
                            <FormControl>
                              <Input {...field} placeholder="0.00" className="rounded-l-none rounded-r-xl bg-white border-slate-200 focus:border-orange-500 focus:ring-orange-500 transition-all font-medium text-lg" data-testid="input-cost-price" />
                            </FormControl>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="purchaseAccount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                            <Wallet className="h-4 w-4 text-orange-500" />
                            Account<span className="text-red-500">*</span>
                          </FormLabel>
                          <Popover open={purchaseAccountOpen} onOpenChange={setPurchaseAccountOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  className="w-full justify-between font-medium bg-white border-slate-200 hover:border-orange-200 transition-all text-slate-700"
                                  data-testid="select-purchase-account"
                                >
                                  {getAccountLabel(field.value)}
                                  <Search className="ml-2 h-4 w-4 shrink-0 opacity-30" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[350px] p-0 shadow-2xl rounded-xl border-slate-200" align="start">
                              <Command>
                                <CommandInput placeholder="Search accounts..." className="border-none focus:ring-0" />
                                <CommandList className="max-h-[350px]">
                                  <CommandEmpty>No account found.</CommandEmpty>
                                  {ACCOUNT_HIERARCHY.map((category) => (
                                    <CommandGroup key={category.category} heading={category.category} className="px-2">
                                      {category.accounts.map((acc) => (
                                        <div key={acc.value}>
                                          <CommandItem
                                            value={acc.label}
                                            onSelect={() => {
                                              form.setValue("purchaseAccount", acc.value);
                                              setPurchaseAccountOpen(false);
                                            }}
                                            className="px-4 py-2 cursor-pointer"
                                          >
                                            <Check className={cn("mr-2 h-4 w-4 text-orange-500", acc.value === field.value ? "opacity-100" : "opacity-0")} />
                                            {acc.label}
                                          </CommandItem>
                                          {'children' in acc && acc.children && acc.children.map((child: any) => (
                                            <CommandItem
                                              key={child.value}
                                              value={child.label}
                                              onSelect={() => {
                                                form.setValue("purchaseAccount", child.value);
                                                setPurchaseAccountOpen(false);
                                              }}
                                              className="pl-8 py-2 cursor-pointer opacity-70 hover:opacity-100"
                                            >
                                              <ArrowRight className="mr-2 h-3 w-3 text-slate-300" />
                                              {child.label}
                                            </CommandItem>
                                          ))}
                                        </div>
                                      ))}
                                    </CommandGroup>
                                  ))}
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="purchaseDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold flex items-center gap-2">
                            <FileText className="h-4 w-4 text-orange-400" />
                            Description
                          </FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Visible on bills" className="bg-white min-h-[100px] border-slate-200 focus:border-orange-500 focus:ring-orange-500 rounded-xl resize-none" data-testid="textarea-purchase-description" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-6 pb-12">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setLocation(returnPath)}
                  className="px-8 font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="px-10 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-100 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  data-testid="button-save-item"
                >
                  Save Item
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>

      {/* Configure Units Modal */}
      <Dialog open={showConfigureUnits} onOpenChange={setShowConfigureUnits}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure Units</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 max-h-[400px] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 pb-2 border-b">
              <Label className="text-red-600">Unit*</Label>
              <Label className="text-slate-600">Unique Quantity Code (UQC)</Label>
            </div>

            {units.map((unit) => (
              <div key={unit.id} className="grid grid-cols-2 gap-4 items-center">
                <Input value={unit.name} disabled className="bg-slate-50" />
                <div className="flex items-center gap-2">
                  <Input value={unit.uqc} disabled className="bg-slate-50 flex-1" />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-red-500 hover:text-red-600"
                    onClick={() => deleteUnitMutation.mutate(unit.id)}
                    data-testid={`button-delete-unit-${unit.id}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            {/* Add New Unit Row */}
            <div className="grid grid-cols-2 gap-4 items-center pt-2 border-t">
              <Input
                placeholder="Unit name"
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                data-testid="input-new-unit-name"
              />
              <div className="flex items-center gap-2">
                <Input
                  placeholder="UQC code"
                  value={newUnitUqc}
                  onChange={(e) => setNewUnitUqc(e.target.value.toUpperCase())}
                  data-testid="input-new-unit-uqc"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-green-500 hover:text-green-600"
                  onClick={handleAddUnit}
                  data-testid="button-add-unit"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfigureUnits(false)} data-testid="button-cancel-units">
              Cancel
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => setShowConfigureUnits(false)}
              data-testid="button-save-units"
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
