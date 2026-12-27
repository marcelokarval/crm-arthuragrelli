import { MARCA_AGX } from "@/lib/branding/desenho-agx";
import { cn } from "@/lib/utils";

type Props = { readonly nome: string; readonly className?: string; readonly decorativo?: boolean };
function acessibilidade(nome: string, decorativo: boolean) {
  return decorativo ? ({ "aria-hidden": true } as const) : ({ role: "img", "aria-label": nome } as const);
}

/** O chamador usa a apresentação resolvida; nunca substituir nome/logo personalizados. */
export function LogotipoAnalitico({ nome, className, decorativo = false }: Props) {
  return (
    <svg viewBox={MARCA_AGX.viewBox} className={cn("shrink-0", className)} {...acessibilidade(nome, decorativo)}>
      <g fill="#155EEF">{MARCA_AGX.shapes.map((shape, index) => <path key={index} {...shape} />)}</g>
      <g fill="var(--color-text)" fillRule="evenodd" transform={MARCA_AGX.nomeTransform}>
        {MARCA_AGX.letras.map((letra) => <path key={letra.transform} {...letra} />)}
      </g>
    </svg>
  );
}

export function SimboloAnalitico({ nome, className, decorativo = false }: Props) {
  return (
    <svg viewBox="0 0 112 108" className={cn("shrink-0", className)} {...acessibilidade(nome, decorativo)}>
      <path fill="#155EEF" fillRule="evenodd" d={MARCA_AGX.simbolo} />
    </svg>
  );
}
