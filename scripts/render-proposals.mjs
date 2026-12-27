import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

mkdirSync('evidence/mockups', { recursive: true });

function getShell(activeTitle, contentHtml) {
  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="light">
<head>
  <meta charset="UTF-8">
  <title>DeskcommCRM - ${activeTitle}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      background-color: #faf9f6;
      color: #1c1a16;
    }
    .bg-surface { background-color: #ffffff; }
    .bg-surface-elevated { background-color: #f5f3ee; }
    .border-warm { border-color: #e6e4df; }
    .text-muted { color: #736e65; }
    .accent-sage { color: #4f6b58; }
    .bg-sage { background-color: #4f6b58; }
    .bg-sage-light { background-color: #eef3ef; }
  </style>
</head>
<body class="flex h-screen overflow-hidden antialiased">
  <aside class="w-60 border-r border-warm bg-surface flex flex-col justify-between shrink-0">
    <div>
      <div class="h-14 flex items-center px-5 border-b border-warm gap-3">
        <div class="w-7 h-7 rounded-lg bg-sage flex items-center justify-center text-white font-bold text-xs">AG</div>
        <div>
          <div class="font-semibold text-xs leading-none">AGX Media LLC</div>
          <div class="text-[10px] text-muted mt-1">Workspace Ativo</div>
        </div>
      </div>
      <div class="p-2.5 space-y-4">
        <div>
          <div class="text-[10px] font-semibold tracking-wider uppercase text-muted px-2.5 mb-1.5">Atendimento</div>
          <div class="space-y-0.5 text-xs">
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>📥</span> Inbox</div>
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>⏱️</span> Radar</div>
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>📅</span> Agenda</div>
          </div>
        </div>
        <div>
          <div class="text-[10px] font-semibold tracking-wider uppercase text-muted px-2.5 mb-1.5">CRM & Canais</div>
          <div class="space-y-0.5 text-xs">
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>📊</span> Pipeline</div>
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>👥</span> Contatos</div>
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>💬</span> WhatsApp</div>
          </div>
        </div>
        <div>
          <div class="text-[10px] font-semibold tracking-wider uppercase text-muted px-2.5 mb-1.5">Análise & Inteligência</div>
          <div class="space-y-0.5 text-xs">
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md bg-sage-light text-sage font-semibold"><span>⚡</span> Jornada de aquisição</div>
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>📈</span> Desempenho</div>
            <div class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-muted"><span>🎯</span> Anúncios Meta</div>
          </div>
        </div>
      </div>
    </div>
    <div class="p-3 border-t border-warm flex items-center justify-between text-[11px] text-muted">
      <span>DeskcommCRM</span>
      <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
    </div>
  </aside>

  <main class="flex-1 flex flex-col overflow-y-auto">
    <header class="h-14 border-b border-warm bg-surface px-6 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2.5">
        <span class="text-xs text-muted">Análise</span>
        <span class="text-muted text-xs">/</span>
        <span class="text-xs font-semibold">${activeTitle}</span>
        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-sage-light text-sage">Fingerprint Live</span>
      </div>
      <div class="flex items-center gap-3 text-xs">
        <div class="border border-warm rounded-md px-2.5 py-1 bg-surface text-muted flex items-center gap-1.5">
          <span>📅</span> 11–14 Set (100 eventos)
        </div>
        <div class="border border-warm rounded-md px-2.5 py-1 bg-surface text-muted">
          Org: <strong class="text-gray-900 font-semibold">AGX Media LLC</strong>
        </div>
      </div>
    </header>

    <div class="p-6 space-y-5">
      ${contentHtml}
    </div>
  </main>
</body>
</html>`;
}

// 1. Proposta 1
const p1 = getShell("Funil VSL2 (Contact) vs VSL3 (SQL)", `
  <div class="flex items-center justify-between border-b border-warm pb-3">
    <div>
      <h1 class="text-xl font-bold text-gray-900">Funil de Velocidade: VSL2 ➔ Form</h1>
      <p class="text-xs text-muted mt-0.5">Objetivo de Marketing: <strong>Contact</strong>. Botão liberado imediatamente na VSL2.</p>
    </div>
    <div class="flex items-center bg-surface-elevated p-1 rounded-lg border border-warm text-xs font-medium">
      <span class="px-3 py-1 rounded-md bg-surface text-gray-900 shadow-sm font-semibold flex items-center gap-1.5">
        <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Funil VSL2 · Contact (Livre)
      </span>
      <span class="px-3 py-1 rounded-md text-muted opacity-50 flex items-center gap-1.5">
        <span>⏳</span> Funil VSL3 · SQL (Temporizado)
      </span>
    </div>
  </div>

  <div class="grid grid-cols-4 gap-3">
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Entradas VSL2</div>
      <div class="text-2xl font-bold text-gray-900 mt-1">78</div>
      <div class="text-[11px] text-emerald-700 mt-0.5">CTA Aberto · Sem atraso</div>
    </div>
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Avanço para Form</div>
      <div class="text-2xl font-bold text-emerald-700 mt-1">6 <span class="text-sm font-normal text-muted">/ 7.7%</span></div>
      <div class="text-[11px] text-muted mt-0.5">Avançaram p/ /aplicacao-form-v2</div>
    </div>
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Tempo de Decisão (Mediana)</div>
      <div class="text-2xl font-bold text-gray-900 mt-1">8.5s</div>
      <div class="text-[11px] text-emerald-700 mt-0.5">Decisão rápida nos primeiros segundos</div>
    </div>
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Tráfego Residual Isolado</div>
      <div class="text-2xl font-bold text-amber-600 mt-1">15</div>
      <div class="text-[11px] text-amber-800 mt-0.5">11 whatsapp / 4 checkout</div>
    </div>
  </div>

  <div class="bg-surface p-5 rounded-xl border border-warm shadow-sm">
    <h3 class="font-semibold text-xs uppercase text-muted mb-4">Progressão Observada no Funil VSL2</h3>
    <div class="flex items-center justify-center gap-6 py-4">
      <div class="w-64 border border-emerald-500/40 bg-emerald-50/20 p-4 rounded-xl text-center">
        <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Origem Principal</span>
        <div class="font-bold text-sm text-gray-900 mt-1">/aplicacao-vsl-v2</div>
        <div class="text-xl font-bold text-gray-900 mt-1">78 <span class="text-xs font-normal text-muted">visitas</span></div>
        <div class="text-[11px] text-muted mt-2 border-t border-warm pt-1.5">Botão Liberado · Meta Contact</div>
      </div>
      <div class="flex flex-col items-center">
        <span class="text-[11px] font-bold text-sage bg-sage-light px-2.5 py-0.5 rounded-full mb-1">6 avanços (7.7%)</span>
        <div class="w-36 h-0.5 bg-sage relative">
          <div class="absolute -top-1 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-sage rotate-45"></div>
        </div>
        <span class="text-[10px] text-muted mt-1">Mediana: 8.5s (Min 3s · Max 22s)</span>
      </div>
      <div class="w-64 border border-sage/40 bg-surface p-4 rounded-xl text-center">
        <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-sage-light text-sage">Destino (Pré-Typeform)</span>
        <div class="font-bold text-sm text-gray-900 mt-1">/aplicacao-form-v2</div>
        <div class="text-xl font-bold text-emerald-700 mt-1">7 <span class="text-xs font-normal text-muted">visitas</span></div>
        <div class="text-[11px] text-muted mt-2 border-t border-warm pt-1.5">Porta de Entrada da Inscrição</div>
      </div>
    </div>
  </div>

  <div class="bg-surface rounded-xl border border-warm shadow-sm overflow-hidden">
    <div class="px-5 py-3 border-b border-warm font-semibold text-xs text-muted uppercase">Eficiência de Conversão por Campanha UTM</div>
    <table class="w-full text-left text-xs">
      <thead class="bg-surface-elevated text-muted uppercase text-[10px]">
        <tr>
          <th class="p-2.5 pl-5">Campanha (Hash Seguro)</th>
          <th class="p-2.5">Visitas VSL2</th>
          <th class="p-2.5">Avanço Form</th>
          <th class="p-2.5">Taxa de Avanço</th>
          <th class="p-2.5 pr-5">Tempo Mediano</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-warm">
        <tr>
          <td class="p-2.5 pl-5 font-mono">campaign-26de2932a1b6...</td>
          <td class="p-2.5 font-semibold">42</td>
          <td class="p-2.5 text-emerald-700 font-bold">3</td>
          <td class="p-2.5 font-medium">7.1%</td>
          <td class="p-2.5 pr-5 text-muted">9.2s</td>
        </tr>
        <tr>
          <td class="p-2.5 pl-5 font-mono">campaign-26c20d36dae3...</td>
          <td class="p-2.5 font-semibold">36</td>
          <td class="p-2.5 text-emerald-700 font-bold">3</td>
          <td class="p-2.5 font-medium">8.3%</td>
          <td class="p-2.5 pr-5 text-muted">7.8s</td>
        </tr>
      </tbody>
    </table>
  </div>
`);
writeFileSync('evidence/mockups/p1.html', p1);

// 2. Proposta 2
const p2 = getShell("Auditoria Forense & Lead Investigator", `
  <div class="flex items-center justify-between border-b border-warm pb-3">
    <div>
      <h1 class="text-xl font-bold text-gray-900">Lead Investigator 360°</h1>
      <p class="text-xs text-muted mt-0.5">Dossiê de integridade, contexto de dispositivo e linha do tempo de rede de cada visitante.</p>
    </div>
    <div class="flex items-center gap-2 text-xs">
      <span class="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold">100% Tráfego Limpo (ISP)</span>
      <span class="px-2.5 py-1 rounded bg-gray-100 text-gray-700 font-semibold">0% Bots / 0% Proxies</span>
    </div>
  </div>

  <div class="grid grid-cols-12 gap-5">
    <div class="col-span-5 bg-surface rounded-xl border border-warm shadow-sm overflow-hidden">
      <div class="p-3 bg-surface-elevated border-b border-warm text-xs font-semibold text-muted uppercase">Visitantes no Radar (Alta Relevância)</div>
      <div class="divide-y divide-warm text-xs">
        <div class="p-3 bg-sage-light/40 border-l-4 border-sage">
          <div class="flex items-center justify-between">
            <span class="font-mono font-bold text-gray-900">#v_bdea9f43c6ee</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">No Form</span>
          </div>
          <div class="text-muted mt-1">VSL2 ➔ Form v2 em 12s · Confiança: 1.00</div>
          <div class="text-[10px] text-muted mt-1.5 flex justify-between">
            <span>campaign-26de2932...</span>
            <span>11 Set 13:16 UTC</span>
          </div>
        </div>
        <div class="p-3 hover:bg-surface-elevated">
          <div class="flex items-center justify-between">
            <span class="font-mono font-bold text-gray-900">#v_407ed2ecc094</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">No Form</span>
          </div>
          <div class="text-muted mt-1">VSL2 ➔ Form v2 em 15s · Confiança: 1.00</div>
          <div class="text-[10px] text-muted mt-1.5 flex justify-between">
            <span>campaign-26c20d36...</span>
            <span>11 Set 21:28 UTC</span>
          </div>
        </div>
        <div class="p-3 hover:bg-surface-elevated">
          <div class="flex items-center justify-between">
            <span class="font-mono font-bold text-gray-900">#v_2c98ebd26001</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Recorrente (2x)</span>
          </div>
          <div class="text-muted mt-1">Revisitou a VSL2 após 24h</div>
          <div class="text-[10px] text-muted mt-1.5 flex justify-between">
            <span>campaign-26c20d36...</span>
            <span>13 Set 16:46 UTC</span>
          </div>
        </div>
      </div>
    </div>

    <div class="col-span-7 bg-surface p-5 rounded-xl border border-warm shadow-sm space-y-4">
      <div class="flex items-center justify-between border-b border-warm pb-3">
        <div>
          <div class="text-[11px] text-muted font-semibold uppercase">Dossiê Selecionado</div>
          <div class="text-base font-bold font-mono text-gray-900 mt-0.5">#v_bdea9f43c6ee</div>
        </div>
        <span class="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">Score de Intenção: 95/100</span>
      </div>

      <div class="grid grid-cols-2 gap-3 text-xs">
        <div class="p-3 bg-surface-elevated rounded-lg">
          <span class="text-muted block text-[11px]">Dispositivo</span>
          <strong class="text-gray-900 block mt-0.5">iPhone · Safari Mobile</strong>
          <span class="text-[10px] text-muted">Fingerprint: Reconhecido (visitorFound)</span>
        </div>
        <div class="p-3 bg-surface-elevated rounded-lg">
          <span class="text-muted block text-[11px]">Rede & Risco</span>
          <strong class="text-gray-900 block mt-0.5">Vivo Fibra (ISP Residencial - BR)</strong>
          <span class="text-[10px] text-emerald-700">Suspect Score: 0.02 (Seguro) · Bot: False</span>
        </div>
      </div>

      <div class="pt-2">
        <div class="text-[11px] font-semibold text-muted uppercase mb-3">Linha do Tempo Forense</div>
        <div class="relative pl-5 border-l-2 border-sage space-y-4 text-xs">
          <div class="relative">
            <span class="w-2.5 h-2.5 bg-sage rounded-full absolute -left-[25px] top-1 ring-4 ring-white"></span>
            <div class="font-bold text-gray-900">Entrada na VSL2 (/aplicacao-vsl-v2)</div>
            <div class="text-muted text-[11px]">11/09/2026 13:16:37 UTC · Campanha: campaign-26de2932...</div>
          </div>
          <div class="relative">
            <span class="w-2.5 h-2.5 bg-emerald-600 rounded-full absolute -left-[25px] top-1 ring-4 ring-white"></span>
            <div class="font-bold text-emerald-800">Avançou para o Formulário (/aplicacao-form-v2)</div>
            <div class="text-muted text-[11px]">11/09/2026 13:16:49 UTC · Transição em 12.0s · Meta Contact atingida</div>
          </div>
          <div class="relative">
            <span class="w-2.5 h-2.5 bg-gray-400 rounded-full absolute -left-[25px] top-1 ring-4 ring-white"></span>
            <div class="font-bold text-gray-700">Reenvio com Enriquecimento de URL (Rev 2)</div>
            <div class="text-muted text-[11px]">11/09/2026 13:17:12 UTC · Mesma requestId acumulou novos parâmetros</div>
          </div>
        </div>
      </div>
    </div>
  </div>
`);
writeFileSync('evidence/mockups/p2.html', p2);

// 3. Proposta 3
const p3 = getShell("Grafo de Rotas & Matriz de Transição", `
  <div class="flex items-center justify-between border-b border-warm pb-3">
    <div>
      <h1 class="text-xl font-bold text-gray-900">Grafo de Rotas & Tráfego Residual</h1>
      <p class="text-xs text-muted mt-0.5">Visualização interativa das transições reais do funil versus links legados e vazamentos.</p>
    </div>
    <span class="text-xs border border-warm bg-surface px-2.5 py-1 rounded-md text-muted font-medium">Ordem Temporal Estrita</span>
  </div>

  <div class="bg-surface rounded-xl border border-warm shadow-sm p-5 relative" style="background-image: radial-gradient(#d1cfc7 1px, transparent 1px); background-size: 16px 16px;">
    <div class="grid grid-cols-12 gap-5 items-center">
      <div class="col-span-8 p-5 bg-surface/95 backdrop-blur rounded-xl border-2 border-sage/40 space-y-4">
        <div class="text-xs font-bold uppercase text-sage flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-sage"></span> Funil Ativo VSL2 (Objetivo Contact)
        </div>
        <div class="flex items-center justify-between gap-4">
          <div class="p-3 bg-surface-elevated border border-warm rounded-lg text-center flex-1">
            <div class="font-bold text-gray-900 text-xs">/aplicacao-vsl-v2</div>
            <div class="text-xl font-bold text-gray-900 mt-0.5">78</div>
            <div class="text-[10px] text-muted">CTA Livre</div>
          </div>
          <div class="flex flex-col items-center">
            <span class="text-[10px] font-bold text-sage bg-sage-light px-2 py-0.5 rounded">6 transições</span>
            <div class="w-28 h-0.5 bg-sage mt-1"></div>
            <span class="text-[9px] text-muted mt-0.5">8.5s mediana</span>
          </div>
          <div class="p-3 bg-surface-elevated border border-warm rounded-lg text-center flex-1">
            <div class="font-bold text-gray-900 text-xs">/aplicacao-form-v2</div>
            <div class="text-xl font-bold text-emerald-700 mt-0.5">7</div>
            <div class="text-[10px] text-muted">Porta Form</div>
          </div>
        </div>
      </div>

      <div class="col-span-4 p-5 bg-amber-50/50 rounded-xl border-2 border-dashed border-amber-300 space-y-3">
        <div class="text-xs font-bold uppercase text-amber-800 flex items-center gap-1.5">
          <span>⚠️</span> Tráfego Residual (Vazamentos)
        </div>
        <div class="p-2.5 bg-white border border-amber-200 rounded-lg flex items-center justify-between text-xs">
          <div>
            <div class="font-semibold text-gray-900">/inscrever-wh-td-v1</div>
            <div class="text-[10px] text-muted">Link legado WhatsApp</div>
          </div>
          <span class="text-base font-bold text-amber-700">11</span>
        </div>
        <div class="p-2.5 bg-white border border-amber-200 rounded-lg flex items-center justify-between text-xs">
          <div>
            <div class="font-semibold text-gray-900">/checkout-wh</div>
            <div class="text-[10px] text-muted">Checkout órfão</div>
          </div>
          <span class="text-base font-bold text-amber-700">4</span>
        </div>
      </div>
    </div>
  </div>

  <div class="bg-surface rounded-xl border border-warm shadow-sm overflow-hidden">
    <div class="px-5 py-3 border-b border-warm font-semibold text-xs text-muted uppercase">Matriz de De-Para de Páginas</div>
    <table class="w-full text-left text-xs">
      <thead class="bg-surface-elevated text-muted uppercase text-[10px]">
        <tr>
          <th class="p-2.5 pl-5">Página Origem</th>
          <th class="p-2.5">Página Destino</th>
          <th class="p-2.5">Classificação</th>
          <th class="p-2.5">Ocorrências</th>
          <th class="p-2.5 pr-5">Tempo de Decisão</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-warm">
        <tr>
          <td class="p-2.5 pl-5 font-semibold">/aplicacao-vsl-v2</td>
          <td class="p-2.5 text-emerald-700 font-semibold">/aplicacao-form-v2</td>
          <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">Funil VSL2 (Contact)</span></td>
          <td class="p-2.5 font-bold">6</td>
          <td class="p-2.5 pr-5 text-muted">8.5s (Min: 3s · Max: 22s)</td>
        </tr>
        <tr>
          <td class="p-2.5 pl-5 font-semibold">/aplicacao-vsl-v2</td>
          <td class="p-2.5 text-muted">Saída direta sem avanço</td>
          <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-semibold">Desengajamento</span></td>
          <td class="p-2.5 font-bold">72</td>
          <td class="p-2.5 pr-5 text-muted">—</td>
        </tr>
        <tr>
          <td class="p-2.5 pl-5 font-semibold">/inscrever-wh-td-v1</td>
          <td class="p-2.5 text-muted">Sem avanço no recorte</td>
          <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">Vazamento Legado</span></td>
          <td class="p-2.5 font-bold">11</td>
          <td class="p-2.5 pr-5 text-muted">—</td>
        </tr>
        <tr>
          <td class="p-2.5 pl-5 font-semibold">/checkout-wh</td>
          <td class="p-2.5 text-muted">Sem avanço no recorte</td>
          <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">Link Órfão</span></td>
          <td class="p-2.5 font-bold">4</td>
          <td class="p-2.5 pr-5 text-muted">—</td>
        </tr>
      </tbody>
    </table>
  </div>
`);
writeFileSync('evidence/mockups/p3.html', p3);

// 4. Proposta 4
const p4 = getShell("Cockpit Unificado da Jornada Agrelli (Master)", `
  <div class="flex items-center justify-between border-b border-warm pb-3">
    <div>
      <h1 class="text-xl font-bold text-gray-900">Jornada de aquisição</h1>
      <p class="text-xs text-muted mt-0.5">Cockpit unificado: qualificação de tráfego, funil de Contact VSL2, radar pré-lead e tráfego residual.</p>
    </div>
    <div class="flex items-center gap-3 text-xs">
      <div class="flex items-center bg-surface-elevated p-0.5 rounded-lg border border-warm">
        <span class="px-2.5 py-1 rounded-md bg-surface text-gray-900 shadow-sm font-semibold flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Funil VSL2 (Contact)
        </span>
        <span class="px-2.5 py-1 rounded-md text-muted opacity-50 flex items-center gap-1.5">
          VSL3 SQL (Em Breve)
        </span>
      </div>
      <button class="px-2.5 py-1 rounded-lg border border-warm bg-surface font-medium hover:bg-surface-elevated text-gray-900">Exportar</button>
    </div>
  </div>

  <div class="grid grid-cols-4 gap-3">
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Entradas VSL2</div>
      <div class="text-2xl font-bold text-gray-900 mt-1">78</div>
      <div class="text-[11px] text-muted mt-0.5">CTA Aberto · Meta Contact</div>
    </div>
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Avanço ao Formulário</div>
      <div class="text-2xl font-bold text-emerald-700 mt-1">6 <span class="text-xs font-normal text-muted">/ 7.7%</span></div>
      <div class="text-[11px] text-emerald-600 mt-0.5">Chegaram na porta do form</div>
    </div>
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Velocidade da Decisão</div>
      <div class="text-2xl font-bold text-gray-900 mt-1">8.5s</div>
      <div class="text-[11px] text-muted mt-0.5">Mediana até o clique</div>
    </div>
    <div class="bg-surface p-4 rounded-xl border border-warm shadow-sm">
      <div class="text-[11px] font-semibold text-muted uppercase">Radar de Alta Intenção</div>
      <div class="text-2xl font-bold text-amber-600 mt-1">15 <span class="text-xs font-normal text-muted">em foco</span></div>
      <div class="text-[11px] text-amber-700 mt-0.5">6 no form + 9 recorrentes</div>
    </div>
  </div>

  <div class="grid grid-cols-12 gap-5">
    <div class="col-span-8 bg-surface p-5 rounded-xl border border-warm shadow-sm flex flex-col justify-between">
      <div class="flex items-center justify-between border-b border-warm pb-2.5">
        <span class="text-xs font-semibold uppercase text-muted">Tração do Funil Ativo (VSL2 ➔ Form)</span>
        <span class="text-xs text-emerald-700 font-medium">93% tráfego parametrizado</span>
      </div>
      <div class="flex items-center justify-center gap-6 py-4">
        <div class="p-3 border border-warm bg-surface-elevated rounded-xl text-center w-52">
          <div class="text-[11px] text-muted">Página VSL2</div>
          <div class="font-bold text-sm text-gray-900 mt-0.5">/aplicacao-vsl-v2</div>
          <div class="text-xl font-bold text-gray-900 mt-0.5">78</div>
        </div>
        <div class="flex flex-col items-center">
          <span class="text-[10px] font-bold text-sage bg-sage-light px-2 py-0.5 rounded-full mb-1">6 avanços (8.5s)</span>
          <div class="w-24 h-0.5 bg-sage relative">
            <div class="absolute -top-1 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-sage rotate-45"></div>
          </div>
        </div>
        <div class="p-3 border border-sage bg-sage-light/20 rounded-xl text-center w-52">
          <div class="text-[11px] text-sage">Porta do Form</div>
          <div class="font-bold text-sm text-gray-900 mt-0.5">/aplicacao-form-v2</div>
          <div class="text-xl font-bold text-emerald-700 mt-0.5">7</div>
        </div>
      </div>
      <div class="text-[11px] text-muted bg-surface-elevated p-2 rounded-lg flex items-center justify-between">
        <span>72 visitantes saíram sem avançar para o formulário.</span>
        <span class="font-semibold text-gray-800">Taxa de avanço: 7.7%</span>
      </div>
    </div>

    <div class="col-span-4 bg-surface p-5 rounded-xl border border-warm shadow-sm flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between border-b border-warm pb-2.5">
          <span class="text-xs font-semibold uppercase text-amber-800 flex items-center gap-1.5">
            <span>⚠️</span> Tráfego Residual
          </span>
          <span class="text-xs text-muted">15 visitas</span>
        </div>
        <p class="text-[11px] text-muted mt-2">Links legados fora do funil oficial de VSL2. Monitorados sem inflar o denominador.</p>
        <div class="space-y-2.5 mt-3 text-xs">
          <div class="p-2.5 bg-amber-50/50 border border-amber-200 rounded-lg flex items-center justify-between">
            <div>
              <div class="font-semibold text-gray-900">/inscrever-wh-td-v1</div>
              <div class="text-[10px] text-muted">Link vazado WhatsApp</div>
            </div>
            <span class="font-bold text-amber-800 text-sm">11</span>
          </div>
          <div class="p-2.5 bg-amber-50/50 border border-amber-200 rounded-lg flex items-center justify-between">
            <div>
              <div class="font-semibold text-gray-900">/checkout-wh</div>
              <div class="text-[10px] text-muted">Checkout legado</div>
            </div>
            <span class="font-bold text-amber-800 text-sm">4</span>
          </div>
        </div>
      </div>
      <div class="text-[10px] text-amber-700 border-t border-warm pt-2 mt-3">
        Atenção: 11 acessos vieram da campanha "e1198ab7...".
      </div>
    </div>
  </div>

  <div class="bg-surface rounded-xl border border-warm shadow-sm overflow-hidden">
    <div class="px-5 py-3 border-b border-warm flex items-center justify-between">
      <div>
        <h3 class="font-semibold text-xs text-gray-900">Radar de Visitantes Pré-Lead (Intenção de Compra)</h3>
        <p class="text-[11px] text-muted">Visitantes com enriquecimento progressivo de URL e ranqueamento comportamental.</p>
      </div>
      <div class="flex items-center gap-1 bg-surface-elevated p-0.5 rounded-lg border border-warm text-[11px]">
        <span class="px-2 py-0.5 rounded-md bg-surface font-semibold text-gray-900 shadow-sm">Todos (100)</span>
        <span class="px-2 py-0.5 rounded-md text-muted">🔥 No Form (6)</span>
        <span class="px-2 py-0.5 rounded-md text-muted">⚡ Recorrentes (9)</span>
        <span class="px-2 py-0.5 rounded-md text-muted">🔗 Residuais (15)</span>
      </div>
    </div>
    <table class="w-full text-left text-xs">
      <thead class="bg-surface-elevated text-muted uppercase text-[10px]">
        <tr>
          <th class="p-2.5 pl-5">Visitante</th>
          <th class="p-2.5">Intenção</th>
          <th class="p-2.5">Trilha Observada</th>
          <th class="p-2.5">Campanha</th>
          <th class="p-2.5">Revisão</th>
          <th class="p-2.5 pr-5">Ocorrido em</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-warm">
        <tr>
          <td class="p-2.5 pl-5 font-mono text-[11px] font-semibold">#v_bdea9f43c6ee</td>
          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">🔥 No Form</span></td>
          <td class="p-2.5 font-medium text-gray-900">/aplicacao-vsl-v2 ➔ /aplicacao-form-v2 (12s)</td>
          <td class="p-2.5 text-muted font-mono text-[10px]">campaign-26de2932...</td>
          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded bg-sage-light text-sage text-[10px] font-medium">Rev 2 (Patch)</span></td>
          <td class="p-2.5 pr-5 text-muted">11 Set 13:16 UTC</td>
        </tr>
        <tr>
          <td class="p-2.5 pl-5 font-mono text-[11px] font-semibold">#v_407ed2ecc094</td>
          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">🔥 No Form</span></td>
          <td class="p-2.5 font-medium text-gray-900">/aplicacao-vsl-v2 ➔ /aplicacao-form-v2 (15s)</td>
          <td class="p-2.5 text-muted font-mono text-[10px]">campaign-26c20d36...</td>
          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-medium">Rev 1 (Base)</span></td>
          <td class="p-2.5 pr-5 text-muted">11 Set 21:28 UTC</td>
        </tr>
        <tr>
          <td class="p-2.5 pl-5 font-mono text-[11px] font-semibold">#v_2c98ebd26001</td>
          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">⚡ Recorrente (2x)</span></td>
          <td class="p-2.5 font-medium text-gray-900">/aplicacao-vsl-v2 (Revisitou após 24h)</td>
          <td class="p-2.5 text-muted font-mono text-[10px]">campaign-26c20d36...</td>
          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded bg-sage-light text-sage text-[10px] font-medium">Rev 2 (Patch)</span></td>
          <td class="p-2.5 pr-5 text-muted">13 Set 16:46 UTC</td>
        </tr>
      </tbody>
    </table>
  </div>
`);
writeFileSync('evidence/mockups/p4.html', p4);

// Playwright render
async function run() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1380, height: 880 } });
  
  const list = [
    { in: 'evidence/mockups/p1.html', out: 'evidence/mockups/proposta-1-funnel-velocity.png' },
    { in: 'evidence/mockups/p2.html', out: 'evidence/mockups/proposta-2-lead-investigator.png' },
    { in: 'evidence/mockups/p3.html', out: 'evidence/mockups/proposta-3-matriz-transicao.png' },
    { in: 'evidence/mockups/p4.html', out: 'evidence/mockups/proposta-4-cockpit-unificado.png' },
  ];

  for (const item of list) {
    const page = await ctx.newPage();
    await page.goto('file://' + process.cwd() + '/' + item.in, { waitUntil: 'networkidle' });
    await page.screenshot({ path: item.out });
    await page.close();
  }
  await browser.close();
  console.log('RENDER_COMPLETE');
}

run().catch(err => { console.error(err); process.exit(1); });
