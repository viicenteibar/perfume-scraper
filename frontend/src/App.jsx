import { useEffect, useMemo, useState } from 'react';
import { fetchFeaturedDeals, searchPerfumes } from './api/searchApi';
import { SearchHeader } from './components/SearchHeader';
import { BestDealBanner } from './components/BestDealBanner';
import { BestByVolumeGrid } from './components/BestByVolumeGrid';
import { FiltersBar } from './components/FiltersBar';
import { ResultsList } from './components/ResultsList';
import { StoreStatusBar } from './components/StoreStatusBar';
import { FeaturedDeals } from './components/FeaturedDeals';

export default function App() {
  const [query, setQuery] = useState('');
  const [includeOutOfStock, setIncludeOutOfStock] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [deals, setDeals] = useState([]);
  const [dealsLoading, setDealsLoading] = useState(false);

  const [selectedVolume, setSelectedVolume] = useState('all');
  const [selectedGender, setSelectedGender] = useState('all');
  const [selectedStore, setSelectedStore] = useState('all');

  const loadDeals = async (refresh = false) => {
    setDealsLoading(true);
    try {
      const res = await fetchFeaturedDeals(refresh);
      setDeals(res.deals || []);
    } catch {
      // Si falla silenciosamente en inicio, el usuario igual puede buscar
    } finally {
      setDealsLoading(false);
    }
  };

  useEffect(() => {
    loadDeals(false);
  }, []);

  const handleSearch = async (overrideQuery) => {
    const term = typeof overrideQuery === 'string' ? overrideQuery : query;
    if (term.trim().length < 2) return;

    if (typeof overrideQuery === 'string') {
      setQuery(overrideQuery);
    }

    setLoading(true);
    setError('');
    setSelectedVolume('all');
    setSelectedGender('all');
    setSelectedStore('all');

    try {
      const result = await searchPerfumes(term, includeOutOfStock);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const results = data?.results || [];

  const availableVolumes = useMemo(() => {
    const set = new Set();
    for (const item of results) {
      if (item.volumeMl) set.add(item.volumeMl);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [results]);

  const baseFilteredResults = useMemo(() => {
    return results.filter((item) => {
      if (selectedGender !== 'all' && item.gender !== selectedGender) return false;
      if (selectedStore !== 'all' && item.storeId !== selectedStore) return false;
      return true;
    });
  }, [results, selectedGender, selectedStore]);

  const filteredResults = useMemo(() => {
    if (selectedVolume === 'all') return baseFilteredResults;
    return baseFilteredResults.filter((item) => item.volumeMl === selectedVolume);
  }, [baseFilteredResults, selectedVolume]);

  const bestItem = useMemo(() => {
    const liquidFragrances = filteredResults.filter(
      (item) => item.inStock && !item.isAccessory && item.volumeMl
    );
    if (liquidFragrances.length > 0) return liquidFragrances[0];

    const fragrances = filteredResults.filter((item) => item.inStock && !item.isAccessory);
    if (fragrances.length > 0) return fragrances[0];

    return filteredResults.find((item) => item.inStock) || filteredResults[0] || null;
  }, [filteredResults]);

  return (
    <main className="container">
      <SearchHeader
        query={query}
        setQuery={setQuery}
        includeOutOfStock={includeOutOfStock}
        setIncludeOutOfStock={setIncludeOutOfStock}
        onSearch={() => handleSearch()}
        loading={loading}
      />

      {error && <div className="error-box">{error}</div>}

      {!data && (
        <FeaturedDeals
          deals={deals}
          loading={dealsLoading}
          onQuickSearch={(term) => handleSearch(term)}
          onRefresh={() => loadDeals(true)}
        />
      )}

      {data && (
        <>
          <StoreStatusBar storeStatus={data.storeStatus} />

          <BestDealBanner bestItem={bestItem} selectedVolume={selectedVolume} />

          {selectedVolume === 'all' && (
            <BestByVolumeGrid
              items={baseFilteredResults}
              onSelectVolume={setSelectedVolume}
            />
          )}

          <FiltersBar
            volumes={availableVolumes}
            selectedVolume={selectedVolume}
            setSelectedVolume={setSelectedVolume}
            selectedGender={selectedGender}
            setSelectedGender={setSelectedGender}
            stores={data.storeStatus}
            selectedStore={selectedStore}
            setSelectedStore={setSelectedStore}
            totalCount={results.length}
            filteredCount={filteredResults.length}
          />

          <ResultsList items={filteredResults} bestUrl={bestItem?.url} />
        </>
      )}
    </main>
  );
}