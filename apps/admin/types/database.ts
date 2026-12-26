export type Certification = {
  id: string;
  title: string;
  issuer: string;
  category: string | null;
  issue_date: string | null;
  credential_id: string | null;
  credential_url: string | null;
  description: string | null;
  image_url: string | null;
  skills: string[];
  featured: boolean;
  display_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type CertificationInput = Omit<
  Certification,
  "id" | "created_at" | "updated_at"
>;

export type Project = {
  id: string;
  name: string;
  role: string;
  description: string[];
  technologies: string[];
  visibility: "opensrc" | "public" | "private";
  repository_url: string | null;
  demo_url: string | null;
  case_study_url: string | null;
  featured: boolean;
  display_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type ProjectInput = Omit<Project, "id" | "created_at" | "updated_at">;

export type ProjectCertification = {
  project_id: string;
  certification_id: string;
  created_at: string;
};

export type Experience = {
  id: string;
  kind: "work" | "education";
  organization: string;
  title: string;
  period: string;
  gpa: string | null;
  description: string;
  achievements: string[];
  logo_src: string | null;
  logo_alt: string | null;
  display_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type ExperienceInput = Omit<
  Experience,
  "id" | "created_at" | "updated_at"
>;

export type PortfolioHero = {
  id: string;
  name: string;
  job_title: string;
  current_focus_title: string;
  current_focus_description: string;
  avatar_url: string | null;
  experience_value: string;
  primary_fields_value: string;
  keywords: string[];
  created_at: string;
  updated_at: string;
};

export type PortfolioHeroInput = Omit<PortfolioHero, "created_at" | "updated_at">;

export type SkillGroup = {
  id: string;
  title: string;
  items: string[];
  core_skills: string[];
  display_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type SkillGroupInput = Omit<SkillGroup, "id" | "created_at" | "updated_at">;

export type Database = {
  public: {
    Tables: {
      skill_groups: {
        Row: SkillGroup;
        Insert: SkillGroupInput;
        Update: Partial<SkillGroupInput>;
        Relationships: [];
      };
      portfolio_hero: {
        Row: PortfolioHero;
        Insert: PortfolioHeroInput;
        Update: Partial<PortfolioHeroInput>;
        Relationships: [];
      };
      certifications: {
        Row: Certification;
        Insert: Partial<CertificationInput> &
          Pick<CertificationInput, "title" | "issuer">;
        Update: Partial<CertificationInput>;
        Relationships: [];
      };
      projects: {
        Row: Project;
        Insert: Partial<ProjectInput> & Pick<ProjectInput, "name" | "role">;
        Update: Partial<ProjectInput>;
        Relationships: [];
      };
      experiences: {
        Row: Experience;
        Insert: Partial<ExperienceInput> &
          Pick<ExperienceInput, "kind" | "organization" | "title" | "period">;
        Update: Partial<ExperienceInput>;
        Relationships: [];
      };
      project_certifications: {
        Row: ProjectCertification;
        Insert: {
          project_id: string;
          certification_id: string;
        };
        Update: {
          project_id?: string;
          certification_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_certifications_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_certifications_certification_id_fkey";
            columns: ["certification_id"];
            isOneToOne: false;
            referencedRelation: "certifications";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          email: string | null;
          role: "admin" | "editor" | "viewer";
          created_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          role?: "admin" | "editor" | "viewer";
        };
        Update: { email?: string | null; role?: "admin" | "editor" | "viewer" };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
