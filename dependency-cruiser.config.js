const app = "^app/";
const packages = "node_modules/";

const onlyMayImport = (name, from, allowed, comment) => ({
  name,
  severity: "error",
  comment,
  from: { path: from },
  to: { path: app, pathNot: allowed },
});

export default {
  forbidden: [
    onlyMayImport(
      "domain-is-pure",
      "^app/domain/",
      ["^app/domain/"],
      "domain imports nothing else from the app.",
    ),
    {
      name: "domain-packages",
      severity: "error",
      comment: "domain has no React, database, network or Node dependencies.",
      from: { path: "^app/domain/", pathNot: "\\.test\\.ts$" },
      to: {
        dependencyTypesNot: ["local"],
        path: ["^node:", packages, "^[^.]"],
        pathNot: [app, "node_modules/(ts-fsrs|zod)/"],
      },
    },
    {
      name: "one-ts-fsrs-adapter",
      severity: "error",
      comment: "Only the scheduling adapter imports ts-fsrs.",
      from: { pathNot: "^app/domain/scheduling/fsrs-adapter\\.ts$" },
      to: { path: "node_modules/ts-fsrs/" },
    },
    onlyMayImport(
      "components-stay-shared",
      "^app/components/",
      ["^app/components/", "^app/styles/", "^app/domain/"],
      "components imports nothing from features, routes or .server.",
    ),
    onlyMayImport(
      "server-imports-domain-only",
      "^app/\\.server/",
      ["^app/\\.server/", "^app/domain/"],
      ".server may import domain.",
    ),
    onlyMayImport(
      "features-stay-separate",
      "^app/features/([^/]+)/",
      ["^app/features/$1/", "^app/components/", "^app/domain/"],
      "features may import components and domain, but never another feature.",
    ),
    {
      name: "no-circular",
      severity: "error",
      comment: "Files must not import each other in a loop.",
      from: {},
      to: { circular: true },
    },
    {
      name: "not-resolvable",
      severity: "error",
      comment: "An import that can't be found would slip past the other rules.",
      from: {},
      to: { couldNotResolve: true, pathNot: "\\+types/" },
    },
    {
      name: "undeclared-package",
      severity: "error",
      comment: "npm also installs packages that package.json doesn't list.",
      from: {},
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "\\+types/" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
