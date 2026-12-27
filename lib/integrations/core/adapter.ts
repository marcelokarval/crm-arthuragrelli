import { z } from "zod";
import type { CapabilityTarget } from "./contracts";

interface SourceProvenance extends CapabilityTarget {
  readonly sourceVersion: string;
  readonly translationVersion: string;
}

export type SourceTranslation<Fact> =
  | { status: "fact"; provenance: SourceProvenance; fact: Fact }
  | { status: "quarantined"; provenance: SourceProvenance; reason: "invalid_source_dto" };

/** Compõe a tradução do DTO de origem dentro de um binding registrado. */
export function createSourceAdapter<Shape extends z.ZodRawShape, Fact>(
  target: CapabilityTarget,
  definition: {
    sourceVersion: string;
    translationVersion: string;
    shape: Shape;
    map: (source: z.output<z.ZodObject<Shape>>) => Fact;
  },
): (dto: unknown) => SourceTranslation<Fact> {
  const {
    organizationId, connectionId, provider, providerVersion, accountId,
    resource, channel, direction, version,
  } = target;
  const { sourceVersion, translationVersion, shape, map } = definition;
  // O vínculo e as versões vêm da composição confiável, nunca do DTO.
  const provenance: SourceProvenance = Object.freeze({
    organizationId, connectionId, provider, providerVersion, accountId,
    resource, channel, direction, version, sourceVersion, translationVersion,
  });
  // z.object descarta chaves desconhecidas; o mapper recebe só a saída validada.
  const schema = z.object(shape);

  return (dto) => {
    const parsed = schema.safeParse(dto);
    if (!parsed.success) {
      return { status: "quarantined", provenance, reason: "invalid_source_dto" };
    }

    return { status: "fact", provenance, fact: map(parsed.data) };
  };
}
