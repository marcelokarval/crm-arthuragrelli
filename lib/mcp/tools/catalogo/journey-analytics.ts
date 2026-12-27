import { declararTools } from "./tipos";
export const TOOLS_JOURNEY_ANALYTICS = declararTools([
  {
    name: "crm_journey_analytics",
    category: "read",
    rotulo: "Investigar jornada de aquisição",
    explicacao:
      "Lista configurações disponíveis e consulta análises e evidências de navegação autorizadas, preservando o recorte e os totais. Não identifica pessoas nem cria contatos.",
    oQueToca: "Jornada e evidências de aquisição",
    risco: "seguro",
    pacotes: ["evoluir"],
  },
]);
