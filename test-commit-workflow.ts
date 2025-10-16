// Test file for pre-commit workflow validation
export interface TestInterface {
  id: number;
  name: string;
  isActive: boolean;
}

export const testFunction = (data: TestInterface): string => {
  if (!data.name) {
    throw new Error("Name is required");
  }

  return `Hello, ${data.name}! Status: ${data.isActive ? "active" : "inactive"}`;
};

// Intentionally poorly formatted code to test auto-fixing
export const poorlyFormattedFunction = (x: number, y: number) => {
  return x + y;
};

// Missing semicolon to test ESLint
export const missingSemicolon = () => {
  console.log("This should have a semicolon");
};
