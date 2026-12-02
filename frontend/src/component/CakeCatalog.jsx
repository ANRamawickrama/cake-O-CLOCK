import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import api, { apiErrorMessage } from "../services/api";
import { getCategory } from "../helpers/cakeCatalog";
import CakeImage from "./CakeImage";
import "../styles/CakeCatalog.css";

function CakeCatalog({ categoryId }) {
  const category = getCategory(categoryId);
  const navigate = useNavigate();

  const [remoteCakes, setRemoteCakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [unavailableImageIds, setUnavailableImageIds] = useState(() => new Set());

  const fetchCakes = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const { data } = await api.get(
        `/api/cakes/type/${encodeURIComponent(category.type)}`
      );
      setRemoteCakes(data || []);
    } catch (error) {
      setRemoteCakes([]);
      setLoadError(apiErrorMessage(error, "Could not load the latest cakes."));
    } finally {
      setLoading(false);
    }
  }, [category.type]);

  useEffect(() => {
    fetchCakes();
  }, [fetchCakes]);

  useEffect(() => {
    setSearch("");
    setUnavailableImageIds(new Set());
  }, [categoryId]);

  const cakes = useMemo(() => {
    const staticCakes = (category.staticCakes || []).map((cake, index) => ({
      id: `static-${category.id}-${index}`,
      type: category.type,
      name: cake.name || category.type,
      image: cake.image,
    }));

    const liveCakes = remoteCakes.map((cake) => ({
      id: cake._id,
      type: cake.type,
      name: cake.name,
      image: cake.image,
    }));

    const merged = [...liveCakes, ...staticCakes];

    const term = search.trim().toLowerCase();
    const filtered = term
      ? merged.filter(
          (cake) =>
            cake.name?.toLowerCase().includes(term) ||
            cake.type.toLowerCase().includes(term)
        )
      : merged;

    return filtered;
  }, [category, remoteCakes, search]);

  const visibleCakes = cakes.filter(
    (cake) => cake.image && !unavailableImageIds.has(cake.id)
  );

  const handleImageUnavailable = useCallback((cakeId) => {
    setUnavailableImageIds((current) => {
      if (current.has(cakeId)) return current;
      const next = new Set(current);
      next.add(cakeId);
      return next;
    });
  }, []);

  const goToOrder = (cake) => {
    navigate("/order", {
      state: {
        cake: {
          _id: cake.id,
          type: cake.type,
          image: cake.image,
        },
      },
    });
  };

  if (!category) return null;

  return (
    <div className="catalogPage">
      <section className="catalogHero" style={{ "--accent": category.accent }}>
        <div className="container catalogHeroInner">
          <nav className="catalogBreadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/menu">Menu</Link>
            <span aria-hidden="true">/</span>
            <span className="catalogBreadcrumbCurrent">{category.title}</span>
          </nav>

          <h1 className="catalogTitle">{category.title}</h1>
          <p className="catalogTagline">{category.tagline}</p>
          <p className="catalogText">{category.description}</p>

          <div className="catalogFacts">
            <span className="catalogFact">
              <strong>{visibleCakes.length}</strong> designs available
            </span>
          </div>
        </div>
      </section>

      <section className="section section--tight section--paper">
        <div className="container">
          <div className="catalogToolbar">
            <div className="catalogSearch">
              <SearchIcon fontSize="small" />
              <label className="srOnly" htmlFor="catalog-search">
                Search designs
              </label>
              <input
                id="catalog-search"
                type="search"
                placeholder="Search designs..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <span className="catalogCount">
              {visibleCakes.length} {visibleCakes.length === 1 ? "design" : "designs"}
            </span>
          </div>

          {loadError && (
            <p className="alert alert-error catalogAlert">{loadError}</p>
          )}

          {loading ? (
            <div className="catalogGrid">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="catalogSkeleton" />
              ))}
            </div>
          ) : visibleCakes.length === 0 ? (
            <div className="catalogEmpty">
              <h2>No designs match your search</h2>
              <p>
                Try a different keyword, or send us your idea and we will design
                it for you.
              </p>
              <div className="catalogEmptyActions">
                {search && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setSearch("")}
                  >
                    Clear search
                  </button>
                )}
                <Link to="/contact" className="btn btn-primary">
                  Request a custom design
                  <ArrowForwardIcon fontSize="small" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="catalogGrid">
              {visibleCakes.map((cake, index) => (
                <article
                  key={cake.id}
                  className="catalogCard"
                  style={{ "--delay": `${Math.min(index, 11) * 45}ms` }}
                >
                  <div className="catalogCardMedia">
                    <CakeImage
                      src={cake.image}
                      alt={cake.type}
                      loading="lazy"
                      onImageError={() => handleImageUnavailable(cake.id)}
                    />
                  </div>

                  <div className="catalogCardBody">
                    <div className="catalogCardFoot">
                      <button
                        type="button"
                        className="catalogCardOrder"
                        aria-label={`Order ${cake.type}`}
                        onClick={() => goToOrder(cake)}
                      >
                        <ShoppingCartIcon fontSize="small" />
                        Order
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default CakeCatalog;
