import "./page-heading.css";

type PageHeadingProps = { children: string; isQuiet?: boolean };

export function PageHeading({ children, isQuiet = false }: PageHeadingProps) {
  return (
    <>
      <title>{`${children} | Memory site`}</title>
      <h1 className={isQuiet ? "page-heading-quiet" : undefined}>{children}</h1>
    </>
  );
}
