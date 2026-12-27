// Não propagar o valor de configuração, o DSN ou a mensagem nativa do driver.
export class DataServiceError extends Error {
  constructor(readonly code: "invalid_config" | "unavailable" | "invalid_request") {
    super(code);
    this.name = "DataServiceError";
  }
}
