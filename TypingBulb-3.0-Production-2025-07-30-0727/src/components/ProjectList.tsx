import React, { useEffect, useState } from 'react';
import { projectService, Project } from '../services/projectService';
import { useAuth } from '../contexts/AuthContext';

const ProjectList: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchProjects = async () => {
      if (!user) {
        setProjects([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const userProjects = await projectService.getUserProjects();
        setProjects(userProjects);
      } catch (err) {
        console.error('Error fetching projects:', err);
        setError('Failed to load projects. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [user]);

  if (!user) {
    return <div className="text-center p-4">Please log in to view your projects.</div>;
  }

  if (loading) {
    return <div className="text-center p-4">Loading projects...</div>;
  }

  if (error) {
    return <div className="text-center p-4 text-red-600">{error}</div>;
  }

  if (projects.length === 0) {
    return (
      <div className="text-center p-4">
        <p>You don't have any projects yet.</p>
        <button 
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          onClick={() => {/* Add your create project function here */}}
        >
          Create Your First Project
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">Your Projects</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <div 
            key={project.id} 
            className="border rounded-lg p-4 shadow hover:shadow-md transition-shadow"
          >
            <h3 className="text-xl font-semibold">{project.name}</h3>
            <p className="text-gray-600 mt-2">{project.description}</p>
            <div className="mt-4 text-sm text-gray-500">
              Last updated: {project.lastModified.toLocaleDateString()}
            </div>
            <div className="mt-4 flex space-x-2">
              <button 
                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                onClick={() => {/* Add your view project function here */}}
              >
                View
              </button>
              <button 
                className="px-3 py-1 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                onClick={() => {/* Add your edit project function here */}}
              >
                Edit
              </button>
              <button 
                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                onClick={async () => {
                  if (window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
                    try {
                      setError(null); // Clear any previous errors
                      console.log('🔍 Delete button clicked for project:', project);
                      
                      // Check if user is logged in
                      if (!user) {
                        throw new Error('You must be logged in to delete a project');
                      }
                      console.log('🔑 Current user:', user);
                      
                      // Use the project service to delete the project
                      // The service will handle authentication and deletion in both local storage and Firebase
                      console.log('🗑️ Calling projectService.deleteProject with ID:', project.id);
                      await projectService.deleteProject(project.id);
                      console.log(`✅ Successfully deleted project: ${project.name}`);
                      
                      // Update the UI by removing the deleted project
                      setProjects(prevProjects => {
                        console.log('🔄 Updating UI, removing project from list');
                        return prevProjects.filter(p => p.id !== project.id);
                      });
                      
                      // Force a re-render
                      setTimeout(() => {
                        console.log('🔄 Forcing re-render');
                        setLoading(true);
                        setTimeout(() => setLoading(false), 10);
                      }, 100);
                    } catch (err) {
                      console.error('❌ Error deleting project:', err);
                      setError(`Failed to delete project: ${err instanceof Error ? err.message : 'Unknown error'}`);
                    }
                  }
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectList;
