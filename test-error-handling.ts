// Test file with intentional errors
export const functionWithTypeError = (x: string): number => {
  return x; // Type error: string is not assignable to number
};

export const functionWithSyntaxError = () => {
  const obj = {
    prop1: "value1",
    prop2: "value2", // Fixed comma
  };
  return obj;
};
