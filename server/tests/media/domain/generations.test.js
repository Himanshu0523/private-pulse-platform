const {
  createGeneration,
  nextGeneration,
  validateGeneration,
  isStaleGeneration
} = require("../../../src/media/domain/generations");

describe("Generations Domain Module", () => {
  it("should initialize a new generation at 1", () => {
    expect(createGeneration()).toBe(1);
  });

  it("should increment generation sequentially", () => {
    const gen1 = createGeneration();
    const gen2 = nextGeneration(gen1);
    expect(gen2).toBe(2);

    const gen3 = nextGeneration(gen2);
    expect(gen3).toBe(3);
  });

  it("should throw error on invalid generation increment targets", () => {
    expect(() => nextGeneration(0)).toThrow();
    expect(() => nextGeneration("invalid")).toThrow();
  });

  it("should correctly validate identical generations", () => {
    expect(validateGeneration(1, 1)).toBe(true);
    expect(validateGeneration(2, 2)).toBe(true);
    expect(validateGeneration(1, 2)).toBe(false);
  });

  it("should detect stale generations", () => {
    expect(isStaleGeneration(2, 1)).toBe(true);
    expect(isStaleGeneration(2, 2)).toBe(false);
    expect(isStaleGeneration(2, 3)).toBe(false);
  });
});
