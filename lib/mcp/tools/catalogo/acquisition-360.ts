import { declararTools } from "./tipos";
export const TOOLS_ACQUISITION_360 = declararTools([
  {
    name: "crm_fingerprint_360_report",
    category: "read",
    rotulo: "Explorar contexto técnico 360",
    explicacao:
      "Consulta eventos e chegadas demonstradas, com filtros e cobertura da extração. Identificadores técnicos não representam pessoas. Não cria contatos nem envia mensagens.",
    oQueToca: "Aquisição e qualidade dos dados",
    risco: "seguro",
    pacotes: ["evoluir"],
  },
]);
