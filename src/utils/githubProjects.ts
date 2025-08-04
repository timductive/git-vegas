/**
 * GitHub Projects API Utilities
 * 
 * Provides functions for searching GitHub Projects v2 using the GraphQL API.
 * GitHub Projects v2 exclusively uses GraphQL - no REST API is available.
 * 
 * For private projects access:
 * - GitHub token is REQUIRED with 'project:read' scope
 * - Token must have access to the user/organization
 * - Some projects may still be restricted based on permissions
 * 
 * Note: The ProjectV2 GraphQL schema:
 * - Uses 'public' field instead of 'visibility' 
 * - 'login' field must be accessed through fragments on owner type
 * - Private projects require authentication and proper scopes
 */

export interface GitHubProject {
  id: string;
  title: string;
  description?: string;
  url: string;
  owner: {
    login: string;
    type: 'User' | 'Organization';
  };
  visibility: 'PUBLIC' | 'PRIVATE';
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSearchParams {
  projectName: string;
  owner?: string;
  githubToken?: string;
}

export interface ProjectSearchResult {
  projects: GitHubProject[];
  totalCount: number;
}

/**
 * GraphQL query to search for organization projects (including private)
 */
const ORGANIZATION_PROJECTS_QUERY = `
  query OrganizationProjects($login: String!, $first: Int = 20) {
    organization(login: $login) {
      projectsV2(first: $first, orderBy: {field: UPDATED_AT, direction: DESC}) {
        totalCount
        nodes {
          id
          title
          shortDescription
          url
          closed
          public
          createdAt
          updatedAt
          owner {
            ... on Organization {
              __typename
              login
            }
            ... on User {
              __typename
              login
            }
          }
        }
      }
    }
  }
`;

/**
 * GraphQL query to search for user projects (including private)
 */
const USER_PROJECTS_QUERY = `
  query UserProjects($login: String!, $first: Int = 20) {
    user(login: $login) {
      projectsV2(first: $first, orderBy: {field: UPDATED_AT, direction: DESC}) {
        totalCount
        nodes {
          id
          title
          shortDescription
          url
          closed
          public
          createdAt
          updatedAt
          owner {
            ... on Organization {
              __typename
              login
            }
            ... on User {
              __typename
              login
            }
          }
        }
      }
    }
  }
`;

/**
 * Makes a GraphQL request to GitHub API
 */
async function makeGraphQLRequest(
  query: string,
  variables: Record<string, any>,
  githubToken?: string
): Promise<any> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/vnd.github.v4+json',
  };

  if (githubToken) {
    headers['Authorization'] = `Bearer ${githubToken}`;
  }

  console.log('Making GraphQL request:', {
    query,
    variables,
    hasToken: !!githubToken
  });

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query,
      variables,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('HTTP Error response:', errorText);
    throw new Error(`GitHub GraphQL API error: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();

  console.log('Raw GraphQL response:', JSON.stringify(result, null, 2));

  if (result.errors && result.errors.length > 0) {
    console.error('GraphQL errors:', result.errors);
    throw new Error(`GraphQL errors: ${result.errors.map((e: any) => e.message).join(', ')}`);
  }

  return result.data;
}

/**
 * Transforms GraphQL project data to our interface
 */
function transformProjectData(projectNode: any): GitHubProject {
  return {
    id: projectNode.id,
    title: projectNode.title,
    description: projectNode.shortDescription || undefined,
    url: projectNode.url,
    owner: {
      login: projectNode.owner?.login || 'Unknown',
      type: projectNode.owner?.__typename === 'Organization' ? 'Organization' : 'User',
    },
    visibility: projectNode.public ? 'PUBLIC' : 'PRIVATE',
    createdAt: projectNode.createdAt,
    updatedAt: projectNode.updatedAt,
  };
}

/**
 * Searches for organization projects
 */
async function searchOrganizationProjects(
  orgLogin: string,
  githubToken?: string
): Promise<GitHubProject[]> {
  try {
    const data = await makeGraphQLRequest(
      ORGANIZATION_PROJECTS_QUERY,
      { login: orgLogin, first: 20 },
      githubToken
    );

    console.log('Organization projects response:', JSON.stringify(data, null, 2));

    if (!data.organization) {
      console.warn(`Organization '${orgLogin}' not found or not accessible`);
      return [];
    }

    if (!data.organization.projectsV2) {
      console.warn(`Organization '${orgLogin}' has no projectsV2 field`);
      return [];
    }

    if (!data.organization.projectsV2.nodes) {
      console.warn(`Organization '${orgLogin}' projectsV2.nodes is null/undefined`);
      return [];
    }
    console.log(data);

    return data.organization.projectsV2.nodes.map(transformProjectData);
  } catch (error) {
    // If organization doesn't exist or access is denied, return empty array
    console.warn(`Failed to fetch organization projects for ${orgLogin}:`, error);
    return [];
  }
}

/**
 * Searches for user projects
 */
async function searchUserProjects(
  userLogin: string,
  githubToken?: string
): Promise<GitHubProject[]> {
  try {
    const data = await makeGraphQLRequest(
      USER_PROJECTS_QUERY,
      { login: userLogin, first: 20 },
      githubToken
    );

    console.log('User projects response:', JSON.stringify(data, null, 2));

    if (!data.user) {
      console.warn(`User '${userLogin}' not found or not accessible`);
      return [];
    }

    if (!data.user.projectsV2) {
      console.warn(`User '${userLogin}' has no projectsV2 field`);
      return [];
    }

    if (!data.user.projectsV2.nodes) {
      console.warn(`User '${userLogin}' projectsV2.nodes is null/undefined`);
      return [];
    }

    return data.user.projectsV2.nodes.map(transformProjectData);
  } catch (error) {
    // If user doesn't exist or access is denied, return empty array
    console.warn(`Failed to fetch user projects for ${userLogin}:`, error);
    return [];
  }
}

/**
 * Filters projects by name (case-insensitive partial match)
 */
function filterProjectsByName(projects: GitHubProject[], searchName: string): GitHubProject[] {
  const searchLower = searchName.toLowerCase();
  return projects.filter(project => 
    project.title.toLowerCase().includes(searchLower) ||
    (project.description && project.description.toLowerCase().includes(searchLower))
  );
}

/**
 * Main function to search for GitHub Projects v2
 * 
 * @param params - Search parameters
 * @returns Promise with search results
 */
export async function searchGitHubProjects(
  params: ProjectSearchParams
): Promise<ProjectSearchResult> {
  const { projectName, owner, githubToken } = params;

  if (!projectName.trim()) {
    throw new Error('Project name is required');
  }

  let allProjects: GitHubProject[] = [];

  try {
    if (owner && owner.trim()) {
      const ownerLogin = owner.trim();
      
      // First, test if projectsV2 is available at all
      console.log('Testing basic projectsV2 access...');
      try {
        await testBasicProjectsV2(ownerLogin, githubToken);
        console.log('projectsV2 field is available');
      } catch (error) {
        console.warn('projectsV2 field test failed:', error);
        
        // Try classic projects as fallback
        console.log('Testing classic projects as fallback...');
        try {
          const classicResult = await testClassicProjects(ownerLogin, githubToken);
          if (classicResult.user?.projects?.nodes?.length > 0) {
            throw new Error(
              `Found classic projects for '${ownerLogin}', but this tool only supports Projects v2. Please migrate your projects to the new GitHub Projects experience.`
            );
          }
        } catch (classicError) {
          console.warn('Classic projects test also failed:', classicError);
        }
        
        throw new Error(
          `Projects v2 API is not available for '${ownerLogin}'. This could be due to: 1) Account doesn't have Projects v2 enabled, 2) Insufficient token permissions, or 3) Projects v2 feature not available for this account type.`
        );
      }
      
      // Try both user and organization endpoints
      const [userProjects, orgProjects] = await Promise.allSettled([
        searchUserProjects(ownerLogin, githubToken),
        searchOrganizationProjects(ownerLogin, githubToken),
      ]);

      if (userProjects.status === 'fulfilled') {
        allProjects.push(...userProjects.value);
      }
      
      if (orgProjects.status === 'fulfilled') {
        allProjects.push(...orgProjects.value);
      }

      // If both failed, we might have an invalid owner
      if (userProjects.status === 'rejected' && orgProjects.status === 'rejected') {
        throw new Error(`Unable to find user or organization '${ownerLogin}'. Please check the owner name and try again.`);
      }

      // If no projects found and no token provided, suggest authentication
      if (allProjects.length === 0 && !githubToken) {
        throw new Error(
          `No projects found for '${ownerLogin}'. This could mean: 1) No projects exist, 2) All projects are private. To access private projects, please provide a GitHub token with 'project:read' scope in the Settings.`
        );
      }
    } else {
      throw new Error(
        'Owner is required for project search. GitHub\'s API requires specifying a user or organization to search their projects.'
      );
    }

    // Filter projects by name
    const filteredProjects = projectName.trim() 
      ? filterProjectsByName(allProjects, projectName.trim())
      : allProjects;

    return {
      projects: filteredProjects,
      totalCount: filteredProjects.length,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to search GitHub projects. Please check your parameters and try again.');
  }
}

/**
 * Test the most basic projectsV2 access
 */
export async function testBasicProjectsV2(
  login: string,
  githubToken?: string
): Promise<any> {
  const basicQuery = `
    query TestBasicProjectsV2($login: String!) {
      user(login: $login) {
        login
        projectsV2(first: 1) {
          __typename
        }
      }
    }
  `;

  try {
    const result = await makeGraphQLRequest(basicQuery, { login }, githubToken);
    console.log('Basic projectsV2 test result:', result);
    return result;
  } catch (error) {
    console.error('Basic projectsV2 test failed:', error);
    throw error;
  }
}

/**
 * Test alternative projects access (classic projects)
 */
export async function testClassicProjects(
  login: string,
  githubToken?: string
): Promise<any> {
  const classicQuery = `
    query TestClassicProjects($login: String!) {
      user(login: $login) {
        login
        projects(first: 1) {
          totalCount
          nodes {
            id
            name
            body
            url
            state
            createdAt
            updatedAt
          }
        }
      }
    }
  `;

  try {
    const result = await makeGraphQLRequest(classicQuery, { login }, githubToken);
    console.log('Classic projects test result:', result);
    return result;
  } catch (error) {
    console.error('Classic projects test failed:', error);
    throw error;
  }
}

/**
 * Introspect user fields to see what's available
 */
export async function introspectUserFields(
  login: string,
  githubToken?: string
): Promise<any> {
  const introspectQuery = `
    query IntrospectUser($login: String!) {
      user(login: $login) {
        login
        name
        bio
        company
        location
        email
        websiteUrl
        createdAt
        updatedAt
      }
    }
  `;

  try {
    const result = await makeGraphQLRequest(introspectQuery, { login }, githubToken);
    console.log('User introspection result:', result);
    return result;
  } catch (error) {
    console.error('User introspection failed:', error);
    throw error;
  }
}

/**
 * Validates GitHub token for project access
 */
export async function validateProjectAccess(githubToken?: string): Promise<boolean> {
  if (!githubToken) {
    return false; // Can still search public projects without token
  }

  try {
    const testQuery = `
      query {
        viewer {
          login
        }
      }
    `;

    await makeGraphQLRequest(testQuery, {}, githubToken);
    return true;
  } catch {
    return false;
  }
}