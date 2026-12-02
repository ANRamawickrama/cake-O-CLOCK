import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import api from "../services/api";
import CakeCatalog from "./CakeCatalog";

const mockNavigate = jest.fn();

jest.mock(
  "react-router-dom",
  () => ({
    Link: "a",
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

jest.mock("../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn() },
  apiErrorMessage: jest.fn(),
}));

jest.mock("./ReviewSection", () => () => null);

describe("CakeCatalog", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("removes a cake card when its image cannot load after retrying", async () => {
    jest.useFakeTimers();
    api.get.mockResolvedValue({
      data: [
        {
          _id: "broken-cake",
          type: "Birthday Cake",
          image: "/uploads/missing.jpg",
        },
        {
          _id: "working-cake",
          type: "Birthday Cake",
          image: "/uploads/working.jpg",
        },
      ],
    });

    const { container } = render(<CakeCatalog categoryId="birthday" />);

    await act(async () => {
      await Promise.resolve();
    });

    const cards = () => container.querySelectorAll(".catalogCard");
    const initialCardCount = cards().length;
    expect(initialCardCount).toBeGreaterThan(2);
    expect(container.querySelector(".catalogCardPrice")).toBeNull();
    expect(container.querySelector(".catalogCardWeight")).toBeNull();

    const brokenImage = cards()[0].querySelector("img");
    fireEvent.error(brokenImage);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    fireEvent.error(brokenImage);

    expect(cards()).toHaveLength(initialCardCount - 1);
    expect(cards()[0].querySelector(".catalogCardOrder")).toBeTruthy();
  });

});
