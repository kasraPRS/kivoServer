export interface WifiConfiguration {
  ssid: string;

  // Reference to encrypted credential storage
  passwordSecretId: string;
}
