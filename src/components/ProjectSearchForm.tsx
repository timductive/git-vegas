import React, { memo, useCallback, useState, FormEvent } from 'react';
import {
  Box,
  Button,
  FormControl,
  TextInput,
  Flash,
} from '@primer/react';
import { searchGitHubProjects, type GitHubProject } from '../utils/githubProjects';
import { useFormContext } from '../App';

interface ProjectSearchFormProps {
  onSearch?: (results: GitHubProject[]) => void;
  onError?: (error: string) => void;
}

const ProjectSearchForm = memo(function ProjectSearchForm({ onSearch, onError }: ProjectSearchFormProps) {
  const [projectName, setProjectName] = useState('');
  const [owner, setOwner] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Get GitHub token from form context
  const { githubToken } = useFormContext();

  const handleProjectNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setProjectName(e.target.value);
      setError(null);
    },
    []
  );

  const handleOwnerChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setOwner(e.target.value);
      setError(null);
    },
    []
  );

  const handleFormSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      
      if (!projectName.trim()) {
        setError('Project name is required');
        return;
      }

      if (!owner.trim()) {
        setError('Owner is required. GitHub\'s API requires specifying a user or organization.');
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const result = await searchGitHubProjects({
          projectName: projectName.trim(),
          owner: owner.trim(),
          githubToken,
        });

        onSearch?.(result.projects);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to search projects';
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [projectName, owner, githubToken, onSearch, onError]
  );

  return (
    <Box>
      <Box
        as="form"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
        }}
        onSubmit={handleFormSubmit}
      >

        {/* Main search fields in a responsive layout */}
        <Box
          sx={{
            display: 'grid',
            gap: 3,
            alignItems: 'flex-start',
            // Desktop: horizontal layout
            gridTemplateColumns: 'minmax(300px, 2fr) minmax(200px, 1fr) auto',
            // Mobile and tablet: Stack vertically
            '@media (max-width: 1023px)': {
              gridTemplateColumns: '1fr',
            },
          }}
        >
          <FormControl required>
            <FormControl.Label>Project Name</FormControl.Label>
            <TextInput
              placeholder="Enter project board name"
              value={projectName}
              onChange={handleProjectNameChange}
              aria-required="true"
              block
            />
          </FormControl>

          <FormControl required>
            <FormControl.Label>Owner</FormControl.Label>
            <TextInput
              placeholder="Username or organization"
              value={owner}
              onChange={handleOwnerChange}
              aria-required="true"
              block
            />
          </FormControl>
          
          <FormControl>
            <FormControl.Label>Action</FormControl.Label>
            <Button
              variant="primary"
              type="submit"
              block
              disabled={loading}
              loading={loading}
              sx={{
                minWidth: '160px',
                textAlign: 'center',
              }}
            >
              {loading ? 'Searching...' : 'Search Projects'}
            </Button>
          </FormControl>
        </Box>
      </Box>

      {error && (
        <Flash variant="danger" sx={{ marginTop: 3 }}>
          {error}
        </Flash>
      )}
    </Box>
  );
});

export default ProjectSearchForm;