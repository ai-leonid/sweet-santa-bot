# Styleguide

Ориентир: существующий код Sweet Santa Bot + TypeScript style.

## Naming

| Style      | Category                                |
|------------|-----------------------------------------|
| PascalCase | Class, Type, Interface, Enum, React component |
| camelCase  | Variable, Function, Parameter           |
| UPPERCASE  | Global constants, enum values           |
| kebab-case | File, Directory                         |
| snake_case | Database table name (`@@map`)           |

- Файл с одним главным экспортом называется как эта сущность в kebab-case: `telegram-provider.tsx`, `exclusion-modal.tsx`.
- Server Actions: `src/app/actions/<area>.ts`.
- Prisma model: PascalCase, table: snake_case.

## Functions and variables

```typescript
function getUserName() {
  return 'John Doe';
}

const apiUrl = 'https://api.example.com';
const API_URL = 'https://api.example.com';
```

Url в camelCase не пишется как URL, кроме глобальных констант.

## Directories

```text
src/components/game/
src/app/actions/
src/lib/
```
