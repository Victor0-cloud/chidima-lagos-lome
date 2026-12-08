/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `polar` turns on Polar checkout. Anything else (or unset) keeps the "Payments coming soon" stub. */
  readonly VITE_PAYMENTS_PROVIDER?: string;
}
