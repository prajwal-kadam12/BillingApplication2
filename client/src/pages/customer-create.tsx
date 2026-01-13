import { useState, useRef, useMemo, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft, Upload, X, Info, Plus, MoreHorizontal, FileText, Trash2, Check, ChevronsUpDown, AlertTriangle, User, Building2, Mail, Phone, CreditCard, Wallet, MapPin, BadgeIndianRupee, Settings, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useAppStore } from "@/lib/store";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const INDIAN_STATES = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "25", name: "Daman and Diu (Old)" },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "27", name: "Maharashtra" },
  { code: "28", name: "Andhra Pradesh (Old)" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman and Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
  { code: "97", name: "Other Territory" },
];

const GST_TREATMENTS = [
  {
    value: "registered_regular",
    label: "Registered Business – Regular",
    description: "Regular business registered under GST"
  },
  {
    value: "registered_composition",
    label: "Registered Business – Composition",
    description: "Registered under GST Composition Scheme"
  },
  {
    value: "unregistered_business",
    label: "Unregistered Business",
    description: "Business not registered under GST"
  },
  {
    value: "consumer",
    label: "Consumer",
    description: "A normal consumer"
  },
  {
    value: "overseas",
    label: "Overseas",
    description: "International import/export parties"
  },
  {
    value: "sez_unit",
    label: "Special Economic Zone (SEZ Unit)",
    description: "Business operating inside SEZ"
  },
  {
    value: "deemed_export",
    label: "Deemed Export",
    description: "Sales to EOU or EPCG license holders"
  },
  {
    value: "tax_deductor",
    label: "Tax Deductor",
    description: "Govt agencies deducting TDS under GST"
  },
  {
    value: "sez_developer",
    label: "SEZ Developer",
    description: "Owner/Developer of SEZ unit"
  },
  {
    value: "isd",
    label: "Input Service Distributor (ISD)",
    description: "Head office distributing GST credits internally"
  }
];

const EXEMPTION_REASONS = [
  "Exempt supply under GST",
  "Export without payment of tax",
  "SEZ supply",
  "Deemed export",
  "Zero-rated supply",
  "Supply to EOU/STP/EHTP",
  "Government entity",
  "Charitable organization",
  "Educational institution",
  "Healthcare services",
];

const PAYMENT_TERMS_OPTIONS = [
  { value: "due_on_receipt", label: "Due on Receipt" },
  { value: "net_15", label: "Net 15" },
  { value: "net_30", label: "Net 30" },
  { value: "net_45", label: "Net 45" },
  { value: "net_60", label: "Net 60" },
  { value: "due_end_of_month", label: "Due end of the month" },
  { value: "due_end_of_next_month", label: "Due end of next month" }
];

const CURRENCIES = [
  { value: "INR", label: "INR - Indian Rupee" },
  { value: "USD", label: "USD - US Dollar" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "AED", label: "AED - UAE Dirham" }
];

const SALUTATIONS: Record<string, string> = {
  mr: "Mr.",
  mrs: "Mrs.",
  ms: "Ms.",
  dr: "Dr.",
};

const customerSchema = z.object({
  customerType: z.enum(["business", "individual"]),
  salutation: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  companyName: z.string().optional(),
  displayName: z.string().min(1, "Display Name is required"),
  email: z.string().email("Invalid email address").or(z.literal("")),
  workPhone: z.string().optional(),
  mobile: z.string().optional(),
  language: z.string().default("English"),

  gstTreatment: z.string().optional(),
  placeOfSupply: z.string().min(1, "Place of Supply is required"),
  gstin: z.string().optional(),
  pan: z.string().optional(),
  taxPreference: z.enum(["taxable", "tax_exempt"]),
  exemptionReason: z.string().optional(),
  currency: z.string().default("INR"),
  openingBalance: z.string().optional(),
  paymentTerms: z.string().optional(),
  enablePortal: z.boolean().default(false),

  billingAddress: z.object({
    attention: z.string().optional(),
    country: z.string().optional(),
    street1: z.string().optional(),
    street2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    phone: z.string().optional(),
    fax: z.string().optional(),
  }),
  shippingAddress: z.object({
    attention: z.string().optional(),
    country: z.string().optional(),
    street1: z.string().optional(),
    street2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    phone: z.string().optional(),
    fax: z.string().optional(),
  }),

  contactPersons: z.array(z.object({
    salutation: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    email: z.string().email("Invalid email").or(z.literal("")),
    workPhone: z.string().optional(),
    mobile: z.string().optional(),
  })),

  remarks: z.string().optional(),
  tags: z.array(z.string()).optional(),
}).refine((data) => {
  if (data.taxPreference === "taxable" && !data.gstTreatment) {
    return false;
  }
  return true;
}, {
  message: "GST Treatment is required for taxable customers",
  path: ["gstTreatment"],
}).refine((data) => {
  if (data.taxPreference === "tax_exempt" && !data.exemptionReason) {
    return false;
  }
  return true;
}, {
  message: "Exemption Reason is required for tax exempt customers",
  path: ["exemptionReason"],
}).refine((data) => {
  if (data.taxPreference === "taxable" && data.gstin) {
    if (data.gstin.length !== 15) {
      return false;
    }
    const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    if (!gstinPattern.test(data.gstin)) {
      return false;
    }
  }
  return true;
}, {
  message: "Invalid GSTIN format. Must be 15 characters (e.g., 27AAGCA4900Q1ZE)",
  path: ["gstin"],
});

type CustomerFormValues = z.infer<typeof customerSchema>;

const defaultValues: CustomerFormValues = {
  customerType: "business",
  displayName: "",
  email: "",
  language: "English",
  gstTreatment: "",
  placeOfSupply: "",
  gstin: "",
  taxPreference: "taxable",
  exemptionReason: "",
  currency: "INR",
  paymentTerms: "due_on_receipt",
  enablePortal: false,
  billingAddress: { street1: "", street2: "", city: "", state: "", country: "", pincode: "" },
  shippingAddress: { street1: "", street2: "", city: "", state: "", country: "", pincode: "" },
  contactPersons: [],
  tags: [],
};

function validateGSTIN(gstin: string): { valid: boolean; message?: string } {
  if (!gstin) return { valid: true };

  if (gstin.length !== 15) {
    return { valid: false, message: "GSTIN must be 15 characters" };
  }

  const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstinPattern.test(gstin)) {
    return { valid: false, message: "Invalid GSTIN format" };
  }

  return { valid: true };
}

function validatePAN(pan: string): { valid: boolean; message?: string } {
  if (!pan) return { valid: true };

  if (pan.length !== 10) {
    return { valid: false, message: "PAN must be 10 characters" };
  }

  const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  if (!panPattern.test(pan)) {
    return { valid: false, message: "Invalid PAN format (e.g., ABCDE1234F)" };
  }

  return { valid: true };
}

function getStateCodeFromGSTIN(gstin: string): string | null {
  if (!gstin || gstin.length < 2) return null;
  return gstin.substring(0, 2);
}

export default function CustomerCreate() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const returnTo = searchParams.get("returnTo");
  const { toast } = useToast();
  const { addCustomer, setPendingCustomerId } = useAppStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [displayNameOpen, setDisplayNameOpen] = useState(false);
  const [displayNameSearch, setDisplayNameSearch] = useState("");
  const [stateOpen, setStateOpen] = useState(false);
  const [stateSearch, setStateSearch] = useState("");
  const [exemptionOpen, setExemptionOpen] = useState(false);
  const [exemptionSearch, setExemptionSearch] = useState("");
  const [gstinWarning, setGstinWarning] = useState<string | null>(null);
  const [gstTreatmentOpen, setGstTreatmentOpen] = useState(false);
  const [gstTreatmentSearch, setGstTreatmentSearch] = useState("");
  const [placeOfSupplyOpen, setPlaceOfSupplyOpen] = useState(false);
  const [placeOfSupplySearch, setPlaceOfSupplySearch] = useState("");
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const [paymentTermsOpen, setPaymentTermsOpen] = useState(false);

  interface AttachedFile {
    id: string;
    name: string;
    size: number;
    type: string;
    data?: string;
  }

  const [documents, setDocuments] = useState<AttachedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const maxSize = 10 * 1024 * 1024;
    const maxFiles = 10;

    if (documents.length + files.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `You can only upload up to ${maxFiles} files.`,
        variant: "destructive",
      });
      return;
    }

    Array.from(files).forEach((file) => {
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds 10MB limit.`,
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const newFile: AttachedFile = {
          id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: file.name,
          size: file.size,
          type: file.type,
          data: e.target?.result as string,
        };
        setDocuments((prev) => [...prev, newFile]);
      };
      reader.readAsDataURL(file);
    });

    if (event.target) {
      event.target.value = "";
    }
  };

  const removeFile = (fileId: string) => {
    setDocuments((prev) => prev.filter((f) => f.id !== fileId));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues,
  });

  const { fields: contactFields, append: appendContact, remove: removeContact } = useFieldArray({
    control: form.control,
    name: "contactPersons",
  });

  const watchSalutation = form.watch("salutation");
  const watchFirstName = form.watch("firstName");
  const watchLastName = form.watch("lastName");
  const watchCompanyName = form.watch("companyName");
  const watchTaxPreference = form.watch("taxPreference");


  const watchPlaceOfSupply = form.watch("placeOfSupply");
  const watchGstin = form.watch("gstin");

  const displayNameOptions = useMemo(() => {
    const options: string[] = [];
    const salutationLabel = watchSalutation ? SALUTATIONS[watchSalutation] : "";
    const firstName = watchFirstName?.trim() || "";
    const lastName = watchLastName?.trim() || "";
    const companyName = watchCompanyName?.trim() || "";

    if (salutationLabel && firstName && lastName) {
      options.push(`${salutationLabel} ${firstName} ${lastName}`);
    }
    if (firstName && lastName) {
      options.push(`${firstName} ${lastName}`);
    }
    if (lastName && firstName) {
      options.push(`${lastName}, ${firstName}`);
    }
    if (companyName) {
      options.push(companyName);
    }
    if (firstName && !lastName) {
      if (salutationLabel) {
        options.push(`${salutationLabel} ${firstName}`);
      }
      options.push(firstName);
    }
    if (lastName && !firstName) {
      if (salutationLabel) {
        options.push(`${salutationLabel} ${lastName}`);
      }
      options.push(lastName);
    }

    return Array.from(new Set(options));
  }, [watchSalutation, watchFirstName, watchLastName, watchCompanyName]);

  useEffect(() => {
    if (watchTaxPreference === "tax_exempt") {
      form.setValue("gstTreatment", "");
      form.setValue("gstin", "");
      setGstinWarning(null);
    } else {
      form.setValue("exemptionReason", "");
    }
  }, [watchTaxPreference, form]);

  useEffect(() => {
    if (watchGstin && watchPlaceOfSupply) {
      const gstinStateCode = getStateCodeFromGSTIN(watchGstin);
      if (gstinStateCode && gstinStateCode !== watchPlaceOfSupply) {
        const gstinState = INDIAN_STATES.find(s => s.code === gstinStateCode);
        const selectedState = INDIAN_STATES.find(s => s.code === watchPlaceOfSupply);
        setGstinWarning(
          `GSTIN state code (${gstinStateCode} - ${gstinState?.name || "Unknown"}) does not match Place of Supply (${selectedState?.name || watchPlaceOfSupply})`
        );
      } else {
        setGstinWarning(null);
      }
    } else {
      setGstinWarning(null);
    }
  }, [watchGstin, watchPlaceOfSupply]);

  const filteredStates = useMemo(() => {
    if (!stateSearch) return INDIAN_STATES;
    const searchLower = stateSearch.toLowerCase();
    return INDIAN_STATES.filter(
      state =>
        state.name.toLowerCase().includes(searchLower) ||
        state.code.includes(searchLower)
    );
  }, [stateSearch]);

  const filteredExemptionReasons = useMemo(() => {
    if (!exemptionSearch) return EXEMPTION_REASONS;
    const searchLower = exemptionSearch.toLowerCase();
    return EXEMPTION_REASONS.filter(reason =>
      reason.toLowerCase().includes(searchLower)
    );
  }, [exemptionSearch]);

  const onSubmit = async (data: CustomerFormValues) => {
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const gstTreatmentLabels: Record<string, string> = {
      "registered_regular": "Registered Business - Regular",
      "registered_composition": "Registered Business - Composition",
      "unregistered": "Unregistered Business",
      "consumer": "Consumer",
      "overseas": "Overseas",
    };

    const selectedState = INDIAN_STATES.find(s => s.code === data.placeOfSupply);

    const billingAddress = {
      street: [data.billingAddress.street1, data.billingAddress.street2].filter(Boolean).join(", ") || "",
      city: data.billingAddress.city || "",
      state: data.billingAddress.state || "",
      country: data.billingAddress.country || "India",
      pincode: data.billingAddress.pincode || "",
    };

    const shippingAddress = {
      street: [data.shippingAddress.street1, data.shippingAddress.street2].filter(Boolean).join(", ") || "",
      city: data.shippingAddress.city || "",
      state: data.shippingAddress.state || "",
      country: data.shippingAddress.country || "India",
      pincode: data.shippingAddress.pincode || "",
    };

    const customerPayload = {
      name: data.displayName,
      displayName: data.displayName,
      companyName: data.companyName || data.displayName,
      email: data.email || "",
      phone: data.workPhone || "",
      workPhone: data.workPhone || "",
      mobile: data.mobile || "",
      gstTreatment: data.taxPreference === "taxable"
        ? (gstTreatmentLabels[data.gstTreatment || ""] || data.gstTreatment || "")
        : "",
      gstin: data.taxPreference === "taxable" ? (data.gstin || "") : "",
      receivables: "0.00",
      avatar: data.displayName.slice(0, 2).toUpperCase(),
      pan: data.pan || "",
      customerType: data.customerType,
      status: "active" as const,
      billingAddress,
      shippingAddress,
      currency: data.currency || "INR",
      paymentTerms: data.paymentTerms || "Due on Receipt",
      placeOfSupply: selectedState ? `${selectedState.code} - ${selectedState.name}` : data.placeOfSupply,
      taxPreference: data.taxPreference,
      exemptionReason: data.taxPreference === "tax_exempt" ? (data.exemptionReason || "") : "",
      portalStatus: (data.enablePortal ? "enabled" : "disabled") as "enabled" | "disabled",
      contactPersons: data.contactPersons || [],
    };

    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(customerPayload),
      });

      if (!response.ok) {
        throw new Error("Failed to create customer");
      }

      const result = await response.json();
      const newCustomer = result.data;

      addCustomer(customerPayload);

      toast({
        title: "Customer Created",
        description: "The customer has been successfully added.",
      });
      setIsSubmitting(false);

      if (returnTo === "invoice") {
        setPendingCustomerId(newCustomer.id);
        setLocation("/invoices/create");
      } else {
        setLocation("/customers");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create customer. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  const handlePrefill = () => {
    toast({
      title: "Fetching GST Details...",
      description: "Connecting to GST portal (Simulation)",
    });
    setTimeout(() => {
      form.setValue("companyName", "Tech Solutions Pvt Ltd");
      form.setValue("displayName", "Tech Solutions");
      form.setValue("gstTreatment", "registered_regular");
      form.setValue("placeOfSupply", "29");
      form.setValue("gstin", "29AAGCA4900Q1ZE");
      toast({
        title: "Details Prefilled",
        description: "Customer details have been populated from GSTIN.",
      });
    }, 1500);
  };

  const copyBillingToShipping = () => {
    const billing = form.getValues("billingAddress");
    form.setValue("shippingAddress", billing);
    toast({
      description: "Billing address copied to shipping address.",
    });
  };

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-4 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer w-fit" onClick={() => setLocation("/customers")} data-testid="link-back-customers">
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm font-medium">Back to Customers</span>
        </div>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900" data-testid="text-page-title">New Customer</h1>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 px-4 py-3 rounded-md flex items-center gap-2 text-sm text-blue-700 mb-8">
        <Info className="h-4 w-4" />
        <span>Prefill Customer details from the GST portal using the Customer's GSTIN.</span>
        <button type="button" onClick={handlePrefill} className="font-semibold hover:underline ml-1" data-testid="button-prefill-gst">Prefill {">"}</button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 gap-8">
            {/* General Information Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-blue-500">
              <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">General Information</h3>
                  <p className="text-sm text-slate-500">Basic details about your customer</p>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <FormField
                      control={form.control}
                      name="customerType"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-slate-400" />
                            Customer Type
                          </FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-row space-x-6 bg-slate-50 p-3 rounded-lg border border-slate-100 w-fit"
                            >
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="business" data-testid="radio-customer-business" />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">Business</FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="individual" data-testid="radio-customer-individual" />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">Individual</FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-4">
                      <div className="space-y-3">
                        <FormLabel className="flex items-center gap-2 text-sm font-medium">
                          <User className="h-4 w-4 text-slate-400" />
                          Primary Contact
                        </FormLabel>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <FormField
                            control={form.control}
                            name="salutation"
                            render={({ field }) => (
                              <FormItem>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="w-full bg-slate-50 border-slate-200" data-testid="select-salutation">
                                      <SelectValue placeholder="Prefix" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="z-[100]">
                                    <SelectItem value="mr">Mr.</SelectItem>
                                    <SelectItem value="mrs">Mrs.</SelectItem>
                                    <SelectItem value="ms">Ms.</SelectItem>
                                    <SelectItem value="dr">Dr.</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="firstName"
                            render={({ field }) => (
                              <FormItem className="sm:col-span-1 border-slate-200">
                                <FormControl>
                                  <Input placeholder="First Name" {...field} className="w-full bg-slate-50 border-slate-200" data-testid="input-first-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="lastName"
                            render={({ field }) => (
                              <FormItem className="sm:col-span-1 border-slate-200">
                                <FormControl>
                                  <Input placeholder="Last Name" {...field} className="w-full bg-slate-50 border-slate-200" data-testid="input-last-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <FormField
                        control={form.control}
                        name="companyName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-slate-400" />
                              Company Name
                            </FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. Acme Corp" {...field} className="bg-slate-50 border-slate-200" data-testid="input-company-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-6">
                    <FormField
                      control={form.control}
                      name="displayName"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="flex items-center gap-1">
                            <span className="text-black after:content-['*'] after:ml-0.5 after:text-red-500 font-medium">
                              Customer Display Name
                            </span>
                            <Info className="h-3.5 w-3.5 text-slate-400" />
                          </FormLabel>

                          <Popover open={displayNameOpen} onOpenChange={setDisplayNameOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  aria-expanded={displayNameOpen}
                                  className={cn(
                                    "w-full justify-between font-normal bg-slate-50 border-slate-200",
                                    !field.value && "text-muted-foreground"
                                  )}
                                  data-testid="combobox-display-name"
                                >
                                  {field.value || "Select or type to add"}
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                              <Command>
                                <CommandInput
                                  placeholder="Select or type to add..."
                                  value={displayNameSearch}
                                  onValueChange={(value) => {
                                    setDisplayNameSearch(value);
                                    field.onChange(value);
                                  }}
                                  data-testid="input-display-name-search"
                                />
                                <CommandList>
                                  <CommandEmpty>
                                    {displayNameSearch ? (
                                      <div
                                        className="py-2 px-3 cursor-pointer hover:bg-accent rounded-sm"
                                        onClick={() => {
                                          field.onChange(displayNameSearch.trim());
                                          setDisplayNameOpen(false);
                                        }}
                                      >
                                        Use "{displayNameSearch.trim()}"
                                      </div>
                                    ) : (
                                      "Type a name or enter contact details above"
                                    )}
                                  </CommandEmpty>
                                  {displayNameOptions.length > 0 && (
                                    <CommandGroup heading="Suggested Names">
                                      {displayNameOptions.map((option) => (
                                        <CommandItem
                                          key={option}
                                          value={option}
                                          onSelect={() => {
                                            field.onChange(option);
                                            setDisplayNameSearch("");
                                            setDisplayNameOpen(false);
                                          }}
                                          data-testid={`option-display-name-${option.replace(/\s+/g, '-').toLowerCase()}`}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              field.value === option ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          {option}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  )}
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-slate-400" />
                            Email Address
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input placeholder="e.g. john@example.com" {...field} className="pl-10 bg-slate-50 border-slate-200" data-testid="input-email" />
                              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <Mail className="h-4 w-4 text-slate-400" />
                              </div>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="workPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-slate-400" />
                              Work Phone
                            </FormLabel>
                            <FormControl>
                              <Input placeholder="" {...field} className="w-full bg-slate-50 border-slate-200" data-testid="input-work-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="mobile"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-slate-400" />
                              Mobile
                            </FormLabel>
                            <FormControl>
                              <Input placeholder="" {...field} className="w-full bg-slate-50 border-slate-200" data-testid="input-mobile" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-8 mt-8">
            {/* Tax & GST Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-amber-500">
              <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <BadgeIndianRupee className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Tax & GST Details</h3>
                  <p className="text-sm text-slate-500">Tax preferences and identification</p>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="taxPreference"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-slate-400" />
                          Tax Preference<span className="text-red-500 ml-0.5">*</span>
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-row space-x-6 bg-slate-50 p-3 rounded-lg border border-slate-100 w-fit"
                          >
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="taxable" data-testid="radio-taxable" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">Taxable</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="tax_exempt" data-testid="radio-tax-exempt" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">Tax Exempt</FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {watchTaxPreference === "taxable" && (
                      <FormField
                        control={form.control}
                        name="gstTreatment"
                        render={({ field }) => {
                          const selectedGstTreatment = GST_TREATMENTS.find(g => g.value === field.value);
                          const filteredGstTreatments = GST_TREATMENTS.filter(treatment =>
                            treatment.label.toLowerCase().includes(gstTreatmentSearch.toLowerCase()) ||
                            treatment.description.toLowerCase().includes(gstTreatmentSearch.toLowerCase())
                          );

                          return (
                            <FormItem className="flex flex-col">
                              <FormLabel className="flex items-center gap-2">
                                <Settings className="h-4 w-4 text-slate-400" />
                                GST Treatment<span className="text-red-500 ml-0.5">*</span>
                              </FormLabel>
                              <Popover open={gstTreatmentOpen} onOpenChange={setGstTreatmentOpen}>
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <Button
                                      variant="outline"
                                      role="combobox"
                                      aria-expanded={gstTreatmentOpen}
                                      className={cn(
                                        "justify-between bg-slate-50 border-slate-200",
                                        !field.value && "text-muted-foreground"
                                      )}
                                      data-testid="button-gst-treatment"
                                    >
                                      {selectedGstTreatment ? selectedGstTreatment.label : "Select a GST treatment"}
                                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                  </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-[400px] p-0">
                                  <Command>
                                    <CommandInput
                                      placeholder="Search GST treatment..."
                                      value={gstTreatmentSearch}
                                      onValueChange={setGstTreatmentSearch}
                                      data-testid="input-gst-treatment-search"
                                    />
                                    <CommandList className="max-h-[300px]">
                                      <CommandEmpty>No GST treatment found</CommandEmpty>
                                      <CommandGroup>
                                        {filteredGstTreatments.map((treatment) => (
                                          <CommandItem
                                            key={treatment.value}
                                            value={treatment.label}
                                            onSelect={() => {
                                              field.onChange(treatment.value);
                                              setGstTreatmentSearch("");
                                              setGstTreatmentOpen(false);
                                            }}
                                            className="flex flex-col items-start p-3 cursor-pointer"
                                            data-testid={`option-gst-treatment-${treatment.value}`}
                                          >
                                            <div className="flex items-center w-full">
                                              <Check
                                                className={cn(
                                                  "mr-2 h-4 w-4",
                                                  field.value === treatment.value ? "opacity-100" : "opacity-0"
                                                )}
                                              />
                                              <div className="flex-1">
                                                <div className="font-medium">{treatment.label}</div>
                                                <div className="text-sm text-slate-500 mt-0.5">{treatment.description}</div>
                                              </div>
                                            </div>
                                          </CommandItem>
                                        ))}
                                      </CommandGroup>
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                              {field.value && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {selectedGstTreatment?.description}
                                </p>
                              )}
                              <FormMessage />
                            </FormItem>
                          );
                        }}
                      />
                    )}

                    {watchTaxPreference === "tax_exempt" && (
                      <FormField
                        control={form.control}
                        name="exemptionReason"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <div className="flex items-center gap-1">
                              <FormLabel className="flex items-center gap-2">
                                <Info className="h-4 w-4 text-slate-400" />
                                Exemption Reason<span className="text-red-500 ml-0.5">*</span>
                              </FormLabel>
                            </div>
                            <Popover open={exemptionOpen} onOpenChange={setExemptionOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={exemptionOpen}
                                    className={cn(
                                      "w-full justify-between font-normal bg-slate-50 border-slate-200",
                                      !field.value && "text-muted-foreground"
                                    )}
                                    data-testid="combobox-exemption-reason"
                                  >
                                    {field.value || "Select or type to add"}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                <Command>
                                  <CommandInput
                                    placeholder="Search or type..."
                                    value={exemptionSearch}
                                    onValueChange={(value) => {
                                      setExemptionSearch(value);
                                    }}
                                    data-testid="input-exemption-search"
                                  />
                                  <CommandList>
                                    <CommandEmpty>
                                      {exemptionSearch ? (
                                        <div
                                          className="py-2 px-3 cursor-pointer hover:bg-accent rounded-sm"
                                          onClick={() => {
                                            field.onChange(exemptionSearch.trim());
                                            setExemptionOpen(false);
                                            setExemptionSearch("");
                                          }}
                                        >
                                          Use "{exemptionSearch.trim()}"
                                        </div>
                                      ) : (
                                        "No exemption reasons found"
                                      )}
                                    </CommandEmpty>
                                    <CommandGroup>
                                      {filteredExemptionReasons.map((reason) => (
                                        <CommandItem
                                          key={reason}
                                          value={reason}
                                          onSelect={() => {
                                            field.onChange(reason);
                                            setExemptionSearch("");
                                            setExemptionOpen(false);
                                          }}
                                          data-testid={`option-exemption-${reason.replace(/\s+/g, '-').toLowerCase()}`}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              field.value === reason ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          {reason}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="placeOfSupply"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-slate-400" />
                            Place of Supply<span className="text-red-500 ml-0.5">*</span>
                          </FormLabel>
                          <Popover open={stateOpen} onOpenChange={setStateOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  aria-expanded={stateOpen}
                                  className={cn(
                                    "w-full justify-between font-normal bg-slate-50 border-slate-200",
                                    !field.value && "text-muted-foreground"
                                  )}
                                  data-testid="combobox-place-of-supply"
                                >
                                  {field.value
                                    ? INDIAN_STATES.find(s => s.code === field.value)?.name || field.value
                                    : "Select State"}
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                              <Command>
                                <CommandInput
                                  placeholder="Search state..."
                                  value={stateSearch}
                                  onValueChange={setStateSearch}
                                  data-testid="input-state-search"
                                />
                                <CommandList className="max-h-[300px]">
                                  <CommandEmpty>No state found</CommandEmpty>
                                  <CommandGroup>
                                    {filteredStates.map((state) => (
                                      <CommandItem
                                        key={state.code}
                                        value={`${state.code} ${state.name}`}
                                        onSelect={() => {
                                          field.onChange(state.code);
                                          setStateSearch("");
                                          setStateOpen(false);
                                        }}
                                        data-testid={`option-state-${state.code}`}
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            field.value === state.code ? "opacity-100" : "opacity-0"
                                          )}
                                        />
                                        {state.name}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* PAN */}
                      <FormField
                        control={form.control}
                        name="pan"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center gap-1">
                              <FormLabel className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-slate-400" />
                                PAN
                              </FormLabel>
                            </div>
                            <FormControl>
                              <Input
                                placeholder="ABCDE1234F"
                                {...field}
                                className="bg-slate-50 border-slate-200"
                                onChange={(e) => {
                                  const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                                  field.onChange(value.substring(0, 10));
                                }}
                                maxLength={10}
                                data-testid="input-pan"
                              />
                            </FormControl>
                            {field.value && !validatePAN(field.value).valid && (
                              <p className="text-red-500 text-sm mt-1">{validatePAN(field.value).message}</p>
                            )}
                          </FormItem>
                        )}
                      />

                      {/* GSTIN */}
                      <FormField
                        control={form.control}
                        name="gstin"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-black flex items-center gap-2">
                              <BadgeIndianRupee className="h-4 w-4 text-slate-400" />
                              GSTIN
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="09ABCDE1234F2Z5"
                                {...field}
                                className="bg-slate-50 border-slate-200"
                                onChange={(e) => {
                                  const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                                  field.onChange(value.substring(0, 15));
                                }}
                                maxLength={15}
                                data-testid="input-gstin"
                              />
                            </FormControl>
                            {field.value && !validateGSTIN(field.value).valid && (
                              <p className="text-red-500 text-sm mt-1">{validateGSTIN(field.value).message}</p>
                            )}
                            {gstinWarning && (
                              <div className="flex items-center gap-1 text-amber-600 text-sm mt-1">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                <span>{gstinWarning}</span>
                              </div>
                            )}
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment & Portal Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-emerald-500">
              <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <Wallet className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Payment & Portal</h3>
                  <p className="text-sm text-slate-500">Default payment settings and portal access</p>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField
                      control={form.control}
                      name="currency"
                      render={({ field }) => {
                        const selectedCurrency = CURRENCIES.find(c => c.value === field.value);
                        const filteredCurrencies = CURRENCIES.filter(currency =>
                          currency.label.toLowerCase().includes(currencySearch.toLowerCase())
                        );

                        return (
                          <FormItem className="flex flex-col">
                            <FormLabel className="flex items-center gap-2">
                              <BadgeIndianRupee className="h-4 w-4 text-slate-400" />
                              Currency
                            </FormLabel>
                            <Popover open={currencyOpen} onOpenChange={setCurrencyOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={currencyOpen}
                                    className={cn(
                                      "justify-between bg-slate-50 border-slate-200",
                                      !field.value && "text-muted-foreground"
                                    )}
                                    data-testid="button-currency"
                                  >
                                    {selectedCurrency ? selectedCurrency.label : "INR - Indian Rupee"}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[300px] p-0">
                                <Command>
                                  <CommandInput
                                    placeholder="Search currency..."
                                    value={currencySearch}
                                    onValueChange={setCurrencySearch}
                                    data-testid="input-currency-search"
                                  />
                                  <CommandList className="max-h-[200px]">
                                    <CommandEmpty>No currency found</CommandEmpty>
                                    <CommandGroup>
                                      {filteredCurrencies.map((currency) => (
                                        <CommandItem
                                          key={currency.value}
                                          value={currency.label}
                                          onSelect={() => {
                                            field.onChange(currency.value);
                                            setCurrencySearch("");
                                            setCurrencyOpen(false);
                                          }}
                                          data-testid={`option-currency-${currency.value}`}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              field.value === currency.value ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          {currency.label}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />

                    <FormField
                      control={form.control}
                      name="openingBalance"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Wallet className="h-4 w-4 text-slate-400" />
                            Opening Balance
                          </FormLabel>
                          <FormControl>
                            <div className="flex items-center">
                              <span className="bg-slate-100 border border-r-0 border-slate-300 rounded-l-md px-3 py-2 text-sm text-slate-500">INR</span>
                              <Input placeholder="0.00" {...field} className="rounded-l-none bg-slate-50 border-slate-200" data-testid="input-opening-balance" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="paymentTerms"
                      render={({ field }) => {
                        const selectedPaymentTerm = PAYMENT_TERMS_OPTIONS.find(p => p.value === field.value);

                        return (
                          <FormItem className="flex flex-col">
                            <FormLabel className="flex items-center gap-2">
                              <Settings className="h-4 w-4 text-slate-400" />
                              Payment Terms
                            </FormLabel>
                            <Popover open={paymentTermsOpen} onOpenChange={setPaymentTermsOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={paymentTermsOpen}
                                    className={cn(
                                      "justify-between bg-slate-50 border-slate-200",
                                      !field.value && "text-muted-foreground"
                                    )}
                                    data-testid="button-payment-terms"
                                  >
                                    {selectedPaymentTerm ? selectedPaymentTerm.label : "Due on Receipt"}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[280px] p-0">
                                <Command>
                                  <CommandList>
                                    <CommandGroup>
                                      {PAYMENT_TERMS_OPTIONS.map((term) => (
                                        <CommandItem
                                          key={term.value}
                                          value={term.label}
                                          onSelect={() => {
                                            field.onChange(term.value);
                                            setPaymentTermsOpen(false);
                                          }}
                                          data-testid={`option-payment-terms-${term.value}`}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              field.value === term.value ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          {term.label}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <FormField
                      control={form.control}
                      name="enablePortal"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-xl p-6 border border-slate-200 bg-emerald-50/30">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="checkbox-enable-portal"
                              className="h-5 w-5"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="text-base font-semibold text-emerald-900">
                              Allow Portal Access
                            </FormLabel>
                            <FormDescription className="text-emerald-600/80">
                              Customer can view invoices and pay online.
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="space-y-3">
                      <Label className="flex items-center gap-2 text-sm font-medium">
                        <Upload className="h-4 w-4 text-slate-400" />
                        Documents
                      </Label>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        multiple
                        className="hidden"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif"
                        data-testid="input-file-upload"
                      />
                      <div
                        className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors cursor-pointer bg-slate-50/50"
                        onClick={() => fileInputRef.current?.click()}
                        data-testid="button-upload-area"
                      >
                        <div className="flex items-center justify-center gap-3">
                          <div className="bg-emerald-100 p-2 rounded-lg">
                            <Upload className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-slate-600">
                            <span className="text-emerald-600 font-medium">Click to upload</span> or drag and drop
                          </div>
                        </div>
                      </div>

                      {documents.length > 0 && (
                        <div className="mt-4 space-y-2" data-testid="list-uploaded-files">
                          {documents.map((file) => (
                            <div
                              key={file.id}
                              className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-100 shadow-sm"
                              data-testid={`file-item-${file.id}`}
                            >
                              <div className="flex items-center gap-3">
                                <FileText className="h-4 w-4 text-slate-400" />
                                <div>
                                  <p className="text-sm font-medium text-slate-700" data-testid={`text-filename-${file.id}`}>{file.name}</p>
                                  <p className="text-xs text-slate-400">{formatFileSize(file.size)}</p>
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeFile(file.id)}
                                data-testid={`button-remove-file-${file.id}`}
                                className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>


          <div className="grid grid-cols-1 gap-8 mt-8">
            {/* Address Details Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-indigo-500">
              <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <MapPin className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Address Details</h3>
                    <p className="text-sm text-slate-500">Billing and shipping information</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyBillingToShipping}
                  className="text-indigo-600 border-indigo-200 hover:bg-indigo-50 gap-2 font-medium"
                  data-testid="button-copy-billing"
                >
                  <MapPin className="h-4 w-4" />
                  Copy Billing to Shipping
                </Button>
              </div>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  {/* Billing Address */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <div className="w-1.5 h-4 bg-indigo-500 rounded-full"></div>
                      <h4 className="font-bold text-slate-800 uppercase tracking-wider text-xs">Billing Address</h4>
                    </div>

                    <FormField
                      control={form.control}
                      name="billingAddress.attention"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Attention</FormLabel>
                          <FormControl>
                            <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-attention" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="billingAddress.country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country / Region</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-slate-50 border-slate-200" data-testid="select-billing-country">
                                <SelectValue placeholder="Select Country" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="India">India</SelectItem>
                              <SelectItem value="USA">USA</SelectItem>
                              <SelectItem value="UK">UK</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-3">
                      <FormField
                        control={form.control}
                        name="billingAddress.street1"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                              <Input placeholder="Street 1" {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-street1" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="billingAddress.street2"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input placeholder="Street 2" {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-street2" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="billingAddress.city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-city" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="billingAddress.state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-state" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="billingAddress.pincode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pin Code</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-pincode" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="billingAddress.phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-billing-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                      <h4 className="font-bold text-slate-800 uppercase tracking-wider text-xs">Shipping Address</h4>
                    </div>

                    <FormField
                      control={form.control}
                      name="shippingAddress.attention"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Attention</FormLabel>
                          <FormControl>
                            <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-attention" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="shippingAddress.country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country / Region</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-slate-50 border-slate-200" data-testid="select-shipping-country">
                                <SelectValue placeholder="Select Country" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="India">India</SelectItem>
                              <SelectItem value="USA">USA</SelectItem>
                              <SelectItem value="UK">UK</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-3">
                      <FormField
                        control={form.control}
                        name="shippingAddress.street1"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                              <Input placeholder="Street 1" {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-street1" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="shippingAddress.street2"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input placeholder="Street 2" {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-street2" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="shippingAddress.city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-city" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="shippingAddress.state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-state" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="shippingAddress.pincode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pin Code</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-pincode" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="shippingAddress.phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input {...field} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" data-testid="input-shipping-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact Persons Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-blue-500">
              <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <User className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Contact Persons</h3>
                    <p className="text-sm text-slate-500">Additional contacts for this customer</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendContact({ salutation: "", firstName: "", lastName: "", email: "", workPhone: "", mobile: "" })}
                  className="text-blue-600 border-blue-200 hover:bg-blue-50 gap-2 font-medium"
                  data-testid="button-add-contact"
                >
                  <Plus className="h-4 w-4" />
                  Add Contact Person
                </Button>
              </div>
              <CardContent className="p-6">
                {contactFields.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                    <User className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-600 font-medium">No contact persons added yet.</p>
                    <p className="text-sm text-slate-400 mt-1">Add contacts who should receive documents and notifications.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <Table>
                      <TableHeader className="bg-slate-50/80">
                        <TableRow>
                          <TableHead className="w-[100px]">Salutation</TableHead>
                          <TableHead>First Name</TableHead>
                          <TableHead>Last Name</TableHead>
                          <TableHead>Email Address</TableHead>
                          <TableHead>Work Phone</TableHead>
                          <TableHead>Mobile</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {contactFields.map((field, index) => (
                          <TableRow key={field.id} data-testid={`row-contact-${index}`} className="hover:bg-slate-50/50">
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`contactPersons.${index}.salutation`}
                                render={({ field }) => (
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger className="bg-white border-slate-200" data-testid={`select-contact-salutation-${index}`}>
                                      <SelectValue placeholder="--" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="mr">Mr.</SelectItem>
                                      <SelectItem value="mrs">Mrs.</SelectItem>
                                      <SelectItem value="ms">Ms.</SelectItem>
                                      <SelectItem value="dr">Dr.</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`contactPersons.${index}.firstName`}
                                render={({ field }) => (
                                  <Input {...field} className="bg-white border-slate-200 min-w-[120px]" data-testid={`input-contact-firstname-${index}`} />
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`contactPersons.${index}.lastName`}
                                render={({ field }) => (
                                  <Input {...field} className="bg-white border-slate-200 min-w-[120px]" data-testid={`input-contact-lastname-${index}`} />
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`contactPersons.${index}.email`}
                                render={({ field }) => (
                                  <Input {...field} type="email" className="bg-white border-slate-200 min-w-[180px]" data-testid={`input-contact-email-${index}`} />
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`contactPersons.${index}.workPhone`}
                                render={({ field }) => (
                                  <Input {...field} className="bg-white border-slate-200 min-w-[120px]" data-testid={`input-contact-workphone-${index}`} />
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`contactPersons.${index}.mobile`}
                                render={({ field }) => (
                                  <Input {...field} className="bg-white border-slate-200 min-w-[120px]" data-testid={`input-contact-mobile-${index}`} />
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeContact(index)}
                                data-testid={`button-remove-contact-${index}`}
                                className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Remarks Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-slate-400">
              <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className="p-2 bg-slate-100 rounded-lg">
                  <FileText className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Remarks</h3>
                  <p className="text-sm text-slate-500">Internal notes and additional information</p>
                </div>
              </div>
              <CardContent className="p-6">
                <FormField
                  control={form.control}
                  name="remarks"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Settings className="h-4 w-4 text-slate-400" />
                        Internal Remarks
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="For internal use only. These remarks won't appear on any documents."
                          className="min-h-[120px] bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                          {...field}
                          data-testid="textarea-remarks"
                        />
                      </FormControl>
                      <FormDescription>
                        Use this space to add specific notes about this customer that your team should know.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>

          <div className="flex items-center gap-3 pt-6 border-t">
            <Button type="submit" disabled={isSubmitting} data-testid="button-save-customer">
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setLocation("/customers")} data-testid="button-cancel">
              Cancel
            </Button>
          </div>
        </form>
      </Form>
    </div >
  );
}
