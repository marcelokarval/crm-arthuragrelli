import { declararTools } from "./tipos";
export const TOOLS_ACQUISITION = declararTools([{
  name: "crm_fingerprint_report", category: "read", rotulo: "Analisar contexto da aquisição",
  explicacao: "Consulta contexto técnico e qualidade dos dados de aquisição, com período e origem das informações. Não cria contatos nem envia mensagens.",
  oQueToca: "Aquisição e qualidade dos dados", risco: "seguro", pacotes: ["evoluir"],
}]);
