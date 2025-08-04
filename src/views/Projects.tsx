import { useState, useCallback } from 'react';
import { Box, Heading, Text, Flash } from '@primer/react';
import ProjectSearchForm from '../components/ProjectSearchForm';
import type { GitHubProject } from '../utils/githubProjects';

function Projects() {
  const [searchResults, setSearchResults] = useState<GitHubProject[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSearch = useCallback((projects: GitHubProject[]) => {
    setHasSearched(true);
    setSearchResults(projects);
    setSearchError(null);
  }, []);

  const handleError = useCallback((error: string) => {
    setSearchError(error);
    setHasSearched(true);
    setSearchResults([]);
  }, []);

  return (
    <Box sx={{ p: 3 }}>

      <ProjectSearchForm onSearch={handleSearch} onError={handleError} />
      
      {/* Show search errors */}
      {searchError && (
        <Flash variant="danger" sx={{ mt: 3 }}>
          {searchError}
        </Flash>
      )}

      {hasSearched && !searchError && (
        <Box sx={{ mt: 4 }}>
          {searchResults.length > 0 ? (
            <>
              <Heading as="h2" sx={{ mb: 3, fontSize: 2 }}>
                Search Results ({searchResults.length})
              </Heading>
              <Box
                sx={{
                  border: '1px solid',
                  borderColor: 'border.default',
                  borderRadius: 2,
                  overflow: 'hidden',
                }}
              >
                {/* Table Header - Hidden on mobile */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr 3fr 1fr',
                    gap: 3,
                    p: 3,
                    bg: 'canvas.subtle',
                    borderBottom: '1px solid',
                    borderColor: 'border.default',
                    fontWeight: 'bold',
                    fontSize: 1,
                    '@media (max-width: 767px)': {
                      display: 'none',
                    },
                  }}
                >
                  <Text>Project Name</Text>
                  <Text>Owner</Text>
                  <Text>Description</Text>
                  <Text>Actions</Text>
                </Box>
                
                {/* Table Rows */}
                {searchResults.map((project, index) => (
                  <Box
                    key={project.id}
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 3fr 1fr',
                      gap: 3,
                      p: 3,
                      borderBottom: index < searchResults.length - 1 ? '1px solid' : 'none',
                      borderColor: 'border.muted',
                      '&:hover': {
                        bg: 'canvas.subtle',
                      },
                      // Mobile: Stack vertically
                      '@media (max-width: 767px)': {
                        gridTemplateColumns: '1fr',
                        gap: 2,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        '@media (max-width: 767px)': {
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 1,
                        },
                      }}
                    >
                      <Text
                        sx={{
                          fontWeight: 'bold',
                          '@media (max-width: 767px)': {
                            fontSize: 2,
                          },
                        }}
                      >
                        {project.title}
                      </Text>
                      <Text
                        sx={{
                          color: 'fg.muted',
                          fontSize: 0,
                          '@media (min-width: 768px)': {
                            display: 'none',
                          },
                        }}
                      >
                        by {project.owner.login} ({project.owner.type})
                      </Text>
                    </Box>
                    
                    <Box
                      sx={{
                        '@media (max-width: 767px)': {
                          display: 'none',
                        },
                      }}
                    >
                      <Text sx={{ fontWeight: 'bold', color: 'fg.default' }}>
                        {project.owner.login}
                      </Text>
                      <Text sx={{ fontSize: 0, color: 'fg.muted' }}>
                        {project.owner.type}
                      </Text>
                    </Box>
                    
                    <Box>
                      <Text
                        sx={{
                          color: 'fg.muted',
                          fontSize: 1,
                          '@media (max-width: 767px)': {
                            fontSize: 1,
                          },
                        }}
                      >
                        {project.description || 'No description available'}
                      </Text>
                      <Text
                        sx={{
                          fontSize: 0,
                          color: 'fg.muted',
                          mt: 1,
                        }}
                      >
                        {project.visibility === 'PUBLIC' ? '🌐 Public' : '🔒 Private'}
                      </Text>
                    </Box>
                    
                    <Text
                      as="a"
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        color: 'accent.fg',
                        textDecoration: 'none',
                        '&:hover': {
                          textDecoration: 'underline',
                        },
                        '@media (max-width: 767px)': {
                          fontSize: 1,
                          fontWeight: 'bold',
                        },
                      }}
                    >
                      View Project →
                    </Text>
                  </Box>
                ))}
              </Box>
            </>
          ) : (
            <Flash variant="warning" sx={{ mt: 3 }}>
              No project boards found. Try searching with different terms.
            </Flash>
          )}
        </Box>
      )}
    </Box>
  );
}

export default Projects;