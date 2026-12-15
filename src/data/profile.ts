export interface SocialLink {
  label: string;
  url: string;
}

export interface Profile {
  name: string;
  position: string;
  greeting: string;
  summary: string;
  about: string[];
  location: string;
  email: string;
  cvPath?: string;
  socials: SocialLink[];
}

export const profile: Profile = {
  name: "Dat Pham",
  position: "Data Scientist & Software Engineer",
  greeting: "Xin chào, tôi là",
  summary:
    "Chuyên sâu về AI RnD (Học máy, Học sâu, Thị giác máy tính), Phát triển Web & Hệ thống vận hành nội bộ (Backoffice).",
  about: [
    "AI & Software Engineer với gần 2 năm kinh nghiệm phát triển ứng dụng Web (E-commerce, F&B, Healthcare) và nghiên cứu mô hình AI. Mình trực tiếp thiết kế, huấn luyện các mô hình Machine Learning, Deep Learning và Computer Vision, đồng thời lập trình hệ thống phần mềm và Backoffice hoàn chỉnh để đưa mô hình vào vận hành thực tế thay vì chỉ dừng lại ở bước thử nghiệm.",
  ],
  location: "Ho Chi Minh City, Vietnam",
  email: "phamvantiendat.work@gmail.com",
  cvPath: "cv.pdf",
  socials: [
    {
      label: "GitHub",
      url: "https://github.com/pvtdat",
    },
    {
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/datphamvantien",
    },
  ],
};
