import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { portalHref } from '../data/format';
import type { Dataset } from '../data/types';
import { useData } from '../data/useData';
import { columnPath } from '../paths';
import MultiSelect from './MultiSelect';

type SortOption = 'dataset' | 'publisher' | 'topics' | 'civicIssues';

const sortedUnique = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

/** Browse datasets by publisher, topic or civic issue; a dataset's title opens its details. */
export default function ExploreDatasets() {
  const { datasets } = useData();
  const [selectedPublishers, setSelectedPublishers] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedCivicIssues, setSelectedCivicIssues] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('dataset');
  const [activeModalDataset, setActiveModalDataset] = useState<Dataset | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModalDataset(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const publishers = sortedUnique(datasets.map(ds => ds.publisher));
  const topics = sortedUnique(datasets.flatMap(ds => ds.topics));
  const civicIssues = sortedUnique(datasets.flatMap(ds => ds.civicIssues));

  // Within a filter a dataset needs any picked value; across filters, all of them.
  const matchesAny = (picked: string[], values: string[]) =>
    picked.length === 0 || values.some(v => picked.includes(v));

  const filteredDatasets = datasets.filter(
    ds =>
      matchesAny(selectedPublishers, [ds.publisher]) &&
      matchesAny(selectedTopics, ds.topics) &&
      matchesAny(selectedCivicIssues, ds.civicIssues),
  );

  const sortedDatasets = [...filteredDatasets].sort((a, b) => {
    if (sortBy === 'publisher') {
      const byPublisher = (a.publisher || '').localeCompare(b.publisher || '');
      if (byPublisher !== 0) return byPublisher;
    } else if (sortBy === 'topics') {
      const firstTopicA = [...a.topics].sort((x, y) => x.localeCompare(y))[0] ?? '';
      const firstTopicB = [...b.topics].sort((x, y) => x.localeCompare(y))[0] ?? '';
      if (!firstTopicA && firstTopicB) return 1;
      if (firstTopicA && !firstTopicB) return -1;
      const byTopic = firstTopicA.localeCompare(firstTopicB);
      if (byTopic !== 0) return byTopic;
    } else if (sortBy === 'civicIssues') {
      const firstIssueA = [...a.civicIssues].sort((x, y) => x.localeCompare(y))[0] ?? '';
      const firstIssueB = [...b.civicIssues].sort((x, y) => x.localeCompare(y))[0] ?? '';
      if (!firstIssueA && firstIssueB) return 1;
      if (firstIssueA && !firstIssueB) return -1;
      const byIssue = firstIssueA.localeCompare(firstIssueB);
      if (byIssue !== 0) return byIssue;
    }
    return a.title.localeCompare(b.title);
  });

  const hasActiveControls =
    selectedPublishers.length > 0 ||
    selectedTopics.length > 0 ||
    selectedCivicIssues.length > 0 ||
    sortBy !== 'dataset';

  const handleClearAll = () => {
    setSelectedPublishers([]);
    setSelectedTopics([]);
    setSelectedCivicIssues([]);
    setSortBy('dataset');
  };

  const toggle = (picked: string[], value: string) =>
    picked.includes(value) ? picked.filter(v => v !== value) : [...picked, value];

  const badgeIndex = (publisher: string) => {
    const i = publishers.indexOf(publisher);
    return i >= 0 ? i % 5 : 0;
  };

  return (
    <>
      {/* Explore Datasets Section */}
      <div className="explore-section">
        <h2 className="explore-heading">
          Explore Datasets
        </h2>
        <p className="explore-subtext">
          Browse City of Toronto datasets by publisher, topic, or civic issue.
        </p>

        <div className="filter-grid">
          <div>
            <label htmlFor="explore-sort-by" className="filter-label">
              Sort by
            </label>
            <select
              id="explore-sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="filter-select"
            >
              <option value="dataset">Dataset (A–Z)</option>
              <option value="publisher">Publisher (A–Z)</option>
              <option value="topics">Topics (A–Z)</option>
              <option value="civicIssues">Civic issues (A–Z)</option>
            </select>
          </div>
          <MultiSelect
            label="Publisher"
            options={publishers}
            selected={selectedPublishers}
            onChange={setSelectedPublishers}
            placeholder="All publishers"
          />
          <MultiSelect
            label="Topic"
            options={topics}
            selected={selectedTopics}
            onChange={setSelectedTopics}
            placeholder="All topics"
          />
          <MultiSelect
            label="Civic issue"
            options={civicIssues}
            selected={selectedCivicIssues}
            onChange={setSelectedCivicIssues}
            placeholder="All civic issues"
          />
          <button
            type="button"
            onClick={handleClearAll}
            disabled={!hasActiveControls}
            className="filter-reset-btn"
          >
            Clear all
          </button>
        </div>

        {/* Dataset Cards Grid */}
        <div className="dataset-cards-grid">
          {sortedDatasets.map((ds) => (
            <div
              key={ds.name}
              className="dataset-card-item"
            >
              <div>
                <button
                  type="button"
                  onClick={() => setActiveModalDataset(ds)}
                  className="dataset-card-title focus:outline-none"
                >
                  {ds.title}
                </button>
                <p className="dataset-card-desc">
                  {ds.excerpt || ds.description}
                </p>

                {/* Clickable Publisher and Topic Pills */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {ds.publisher && (
                    <button
                      type="button"
                      onClick={() => setSelectedPublishers(p => toggle(p, ds.publisher))}
                      aria-pressed={selectedPublishers.includes(ds.publisher)}
                      data-publisher-index={badgeIndex(ds.publisher)}
                      className="publisher-badge cursor-pointer hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      title={
                        selectedPublishers.includes(ds.publisher)
                          ? `Stop filtering by ${ds.publisher}`
                          : `Filter by ${ds.publisher}`
                      }
                    >
                      {ds.publisher}
                    </button>
                  )}
                  {ds.topics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setSelectedTopics(t => toggle(t, topic))}
                      aria-pressed={selectedTopics.includes(topic)}
                      className="publisher-badge cursor-pointer hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      title={
                        selectedTopics.includes(topic)
                          ? `Stop filtering by ${topic}`
                          : `Filter by ${topic}`
                      }
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              {/* Card Footer Download Link */}
              <div className="dataset-card-footer">
                <a
                  href={portalHref(ds.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dataset-card-link"
                >
                  Get Dataset <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dataset Details Modal */}
      {activeModalDataset && (
        <div
          className="modal-backdrop"
          onClick={() => setActiveModalDataset(null)}
        >
          <div
            className="modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <h3 className="modal-title">
                  {activeModalDataset.title}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span
                    data-publisher-index={badgeIndex(activeModalDataset.publisher)}
                    className="publisher-badge inline-block"
                  >
                    {activeModalDataset.publisher}
                  </span>
                  {[...activeModalDataset.topics, ...activeModalDataset.civicIssues].map((label) => (
                    <span key={label} className="publisher-badge inline-block">
                      {label}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalDataset(null)}
                className="modal-close-btn focus:outline-none"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="modal-body">
              <div>
                <h4 className="modal-section-title">
                  Description
                </h4>
                <p className="modal-description-text">
                  {activeModalDataset.excerpt || activeModalDataset.description}
                </p>
                {activeModalDataset.excerpt &&
                  activeModalDataset.description &&
                  activeModalDataset.description !== activeModalDataset.excerpt && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[0.8rem] text-[var(--accent)]">
                        Full description
                      </summary>
                      {/* The portal's description is Markdown; shown as plain text for now. */}
                      <p className="modal-description-text mt-2 whitespace-pre-line">
                        {activeModalDataset.description}
                      </p>
                    </details>
                  )}
              </div>

              <div>
                <h4 className="modal-section-title mb-2">
                  Columns ({activeModalDataset.columns.length})
                </h4>
                {activeModalDataset.columns.length > 0 ? (
                  <div className="modal-dictionary-container">
                    {activeModalDataset.columns.map((col) => (
                      <div key={col.key} className="modal-dictionary-row">
                        {col.joinable ? (
                          <Link
                            to={columnPath(col)}
                            className="font-mono text-[var(--accent)] font-semibold hover:underline"
                            title="Find columns that join with this one"
                          >
                            {col.name}
                          </Link>
                        ) : (
                          <code className="font-mono text-[var(--text)] font-semibold">{col.name}</code>
                        )}
                        <span className="text-[11px] text-dim italic">{col.resource}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-dim italic">
                    No column details available for this dataset.
                  </p>
                )}
                <p className="mt-2 text-[11px] text-dim">
                  Joinable columns are linked.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="modal-footer">
              <a
                href={portalHref(activeModalDataset.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-footer-link"
              >
                Get Dataset <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                onClick={() => setActiveModalDataset(null)}
                className="modal-footer-action-btn"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}