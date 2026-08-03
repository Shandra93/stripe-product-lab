import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api } from "../api/client";

const Context = createContext(null);
const PROFILE_STORAGE_KEY = "stripe-product-lab-customer-profile";
const CUSTOMER_STORAGE_KEY = "stripe-product-lab-active-customer";
const DEFAULT_PROFILE = {
  name: "Demo Customer",
  email: "demo.customer@example.com",
  phone: "",
};

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

export function DemoCustomerProvider({ children }) {
  const [profile, setProfile] = useState(() =>
    readStorage(PROFILE_STORAGE_KEY, DEFAULT_PROFILE),
  );
  const [customer, setCustomer] = useState(() =>
    readStorage(CUSTOMER_STORAGE_KEY, null),
  );
  const [status, setStatus] = useState(customer ? "ready" : "loading");
  const [error, setError] = useState("");
  const initialized = useRef(false);

  function persistCustomer(nextCustomer) {
    setCustomer(nextCustomer);
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(nextCustomer));
  }

  async function save(nextProfile = profile) {
    setStatus("loading");
    setError("");

    try {
      const result = await api.ensureCustomer(nextProfile);
      const normalizedProfile = {
        name: result.customer.name || nextProfile.name || "",
        email: result.customer.email || nextProfile.email || "",
        phone: result.customer.phone || nextProfile.phone || "",
      };

      setProfile(normalizedProfile);
      persistCustomer(result.customer);
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(normalizedProfile),
      );
      setStatus("ready");
      return result.customer;
    } catch (requestError) {
      setStatus("error");
      setError(requestError.message || "No fue posible preparar el Customer.");
      throw requestError;
    }
  }

  async function useExistingCustomer(reference) {
    const normalizedReference = String(reference || "").trim();

    if (!normalizedReference) {
      const validationError = new Error("Ingresa un Customer ID o email.");
      setStatus("error");
      setError(validationError.message);
      throw validationError;
    }

    setStatus("loading");
    setError("");

    try {
      const result = await api.selectCustomer(normalizedReference);
      const nextCustomer = result.customer;
      const nextProfile = {
        name: nextCustomer.name || "",
        email: nextCustomer.email || "",
        phone: nextCustomer.phone || "",
      };

      setProfile(nextProfile);
      persistCustomer(nextCustomer);
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      setStatus("ready");
      return nextCustomer;
    } catch (requestError) {
      setStatus("error");
      setError(requestError.message || "No fue posible encontrar el Customer.");
      throw requestError;
    }
  }

  function clearCustomer() {
    setCustomer(null);
    setProfile(DEFAULT_PROFILE);
    setStatus("idle");
    setError("");
    localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    localStorage.removeItem(PROFILE_STORAGE_KEY);
  }

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (customer?.id) {
      setStatus("ready");
      return;
    }

    save(profile).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      profile,
      customer,
      status,
      error,
      loading: status === "loading",
      save,
      ensureCustomer: save,
      useExistingCustomer,
      clearCustomer,
    }),
    [profile, customer, status, error],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDemoCustomer() {
  const value = useContext(Context);
  if (!value) {
    throw new Error(
      "useDemoCustomer must be used inside DemoCustomerProvider",
    );
  }
  return value;
}
