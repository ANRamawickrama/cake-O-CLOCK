import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import api from "../services/api";
import CakeCatalog from "./CakeCatalog";

jest.mock(
  "react-router-dom",
  () => ({
    Link: "a",
    useNavigate: () => jest.fn(),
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
          price: 4800,
          image: "/uploads/missing.jpg",
        },
        {
          _id: "working-cake",
          type: "Birthday Cake",
          price: 4800,
          image: "/uploads/working.jpg",
        },
      ],
    });

    const { container } = render(<CakeCatalog categoryId="birthday" />);

    await act(async () => {
      await Promise.resolve();
    });

    const liveCards = () => container.querySelectorAll(".catalogCardBadge");
    expect(liveCards()).toHaveLength(2);

    const brokenImage = liveCards()[0].closest(".catalogCard").querySelector("img");
    fireEvent.error(brokenImage);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    fireEvent.error(brokenImage);

    expect(liveCards()).toHaveLength(1);
    expect(
      container.querySelector(".catalogCardBadge").closest(".catalogCard")
        .textContent
    ).toContain("Birthday Cake");
  });
});
