import { list } from "@keystone-6/core";
import { denyAll } from "@keystone-6/core/access";
import { text, timestamp, float, integer, relationship } from "@keystone-6/core/fields";

/** 인증된 세션이 있을 때만 허용. UI/GraphQL 양쪽 모두 적용된다. */
const requireSession = ({ session }: { session?: { data?: unknown } }) =>
  Boolean(session?.data);

type FieldDef = {
  type: "string" | "timestamp" | "float" | "integer" | "relationship";
  required?: boolean;
  unique?: boolean;
  maxLength?: number;
  defaultNow?: boolean;
  default?: number;
  label?: string;
  /** for type === "relationship" */
  ref?: string;
  many?: boolean;
};

type ListOptions = {
  /** Singleton 리스트: Create/Delete 차단, 단일 row만 편집 가능 */
  singleton?: boolean;
};

export function buildKeystoneList(
  tableName: string,
  fields: Record<string, FieldDef>,
  options: ListOptions = {},
) {
  const keystoneFields: Record<string, any> = {};

  for (const [name, def] of Object.entries(fields)) {
    switch (def.type) {
      case "string":
        keystoneFields[name] = text({
          validation: {
            isRequired: def.required ?? false,
            ...(def.maxLength ? { length: { max: def.maxLength } } : {}),
          },
          ...(def.unique ? { isIndexed: "unique" as const } : {}),
          ...(def.label ? { ui: { description: def.label } } : {}),
        });
        break;
      case "timestamp":
        keystoneFields[name] = timestamp({
          ...(def.defaultNow ? { defaultValue: { kind: "now" as const } } : {}),
          db: { map: name },
          ...(def.label ? { ui: { description: def.label } } : {}),
        });
        break;
      case "float":
        keystoneFields[name] = float({
          ...(def.default !== undefined ? { defaultValue: def.default } : {}),
          db: { map: name },
          ...(def.label ? { ui: { description: def.label } } : {}),
        });
        break;
      case "integer":
        keystoneFields[name] = integer({
          ...(def.default !== undefined ? { defaultValue: def.default } : {}),
          db: { map: name },
          ...(def.label ? { ui: { description: def.label } } : {}),
        });
        break;
      case "relationship":
        if (!def.ref) {
          throw new Error(`relationship field "${name}" requires "ref"`);
        }
        keystoneFields[name] = relationship({
          ref: def.ref,
          many: def.many ?? false,
          ...(def.label ? { ui: { description: def.label } } : {}),
        });
        break;
    }
  }

  const access = options.singleton
    ? {
        operation: {
          query: requireSession,
          create: denyAll,
          update: requireSession,
          delete: denyAll,
        },
      }
    : {
        operation: {
          query: requireSession,
          create: requireSession,
          update: requireSession,
          delete: requireSession,
        },
      };

  const ui = options.singleton
    ? { hideCreate: true, hideDelete: true }
    : undefined;

  return list({
    access,
    db: { map: tableName },
    fields: keystoneFields,
    ...(ui ? { ui } : {}),
  });
}
