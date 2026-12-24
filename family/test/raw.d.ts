// A file's own text, for a test that holds the code to what's deployed with it.
declare module "*.toml?raw" {
  const text: string;
  export default text;
}
