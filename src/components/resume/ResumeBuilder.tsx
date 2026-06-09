import React, { useState, useEffect } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Separator } from '../ui/separator';
import { Plus, Trash2, Download, FileText, ScanSearch, CheckCircle, AlertCircle, X } from 'lucide-react';
import { Resume, Education, WorkExperience, Skill, ResumeTemplate } from '@/types/resume';
import resumeService, { TEMPLATE_PREVIEWS } from '@/services/resume';
import { useAuth } from '@/context/AuthContext';
import TemplateSelector from './TemplateSelector';
import AtsScoreModal from './AtsScoreModal';

interface ResumeBuilderProps {
  onSave?: () => void;
}

const ResumeBuilder: React.FC<ResumeBuilderProps> = ({ onSave }) => {
  const { user } = useAuth();
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ResumeTemplate>(ResumeTemplate.CLASSIC);
  const [atsOpen, setAtsOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (user) {
      console.log('User found:', user);
      loadResume();
    }
  }, [user]);

  const loadResume = async () => {
    try {
      if (!user) return;
      const data = await resumeService.getResume(user._id);
      console.log('Resume loaded:', data);
      setResume(data);
      if (data.template) {
        setSelectedTemplate(data.template);
      }
    } catch (error) {
      console.error('Failed to load resume:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBasicInfoChange = (field: keyof Resume['content']['basics'], value: string) => {
    if (!resume) return;
    setResume({
      ...resume,
      content: {
        ...resume.content,
        basics: { ...resume.content.basics, [field]: value }
      }
    });
  };

  const addEducation = () => {
    if (!resume) return;
    const newEducation: Education = {
      institution: '',
      degree: '',
      field: '',
      startDate: '',
      endDate: ''
    };
    setResume({
      ...resume,
      content: {
        ...resume.content,
        education: [...resume.content.education, newEducation]
      }
    });
  };

  const updateEducation = (index: number, field: keyof Education, value: string) => {
    if (!resume) return;
    const updatedEducation = [...resume.content.education];
    updatedEducation[index] = {
      ...updatedEducation[index],
      [field]: value
    };
    setResume({
      ...resume,
      content: {
        ...resume.content,
        education: updatedEducation
      }
    });
  };

  const removeEducation = (index: number) => {
    if (!resume) return;
    setResume({
      ...resume,
      content: {
        ...resume.content,
        education: resume.content.education.filter((_, i) => i !== index)
      }
    });
  };

  const addExperience = () => {
    if (!resume) return;
    const newExperience: WorkExperience = {
      company: '',
      position: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      summary: ''
    };
    setResume({
      ...resume,
      content: {
        ...resume.content,
        workExperience: [...resume.content.workExperience, newExperience]
      }
    });
  };

  const updateExperience = (index: number, field: keyof WorkExperience, value: string | boolean) => {
    if (!resume) return;
    const updatedExperience = [...resume.content.workExperience];
    updatedExperience[index] = {
      ...updatedExperience[index],
      [field]: value
    };
    setResume({
      ...resume,
      content: {
        ...resume.content,
        workExperience: updatedExperience
      }
    });
  };

  const removeExperience = (index: number) => {
    if (!resume) return;
    setResume({
      ...resume,
      content: {
        ...resume.content,
        workExperience: resume.content.workExperience.filter((_, i) => i !== index)
      }
    });
  };

  const addSkill = () => {
    if (!resume) return;
    const newSkill: Skill = {
      category: '',
      items: []
    };
    setResume({
      ...resume,
      content: {
        ...resume.content,
        skills: [...resume.content.skills, newSkill]
      }
    });
  };

  const updateSkill = (index: number, field: keyof Skill, value: string) => {
    if (!resume) return;
    const updatedSkills = [...resume.content.skills];
    if (field === 'category') {
      updatedSkills[index] = {
        ...updatedSkills[index],
        category: value
      };
    }
    setResume({
      ...resume,
      content: {
        ...resume.content,
        skills: updatedSkills
      }
    });
  };

  const updateSkillItems = (skillIndex: number, items: string) => {
    if (!resume) return;
    const updatedSkills = [...resume.content.skills];
    updatedSkills[skillIndex] = {
      ...updatedSkills[skillIndex],
      items: items.split(',').map(item => item.trim())
    };
    setResume({
      ...resume,
      content: {
        ...resume.content,
        skills: updatedSkills
      }
    });
  };

  const removeSkill = (index: number) => {
    if (!resume) return;
    setResume({
      ...resume,
      content: {
        ...resume.content,
        skills: resume.content.skills.filter((_, i) => i !== index)
      }
    });
  };

  const handleTemplateChange = async (template: ResumeTemplate) => {
    if (!resume) return;
    setSelectedTemplate(template);
    try {
      await resumeService.updateTemplate(resume._id, template);
    } catch (error) {
      console.error('Failed to update template:', error);
    }
  };

  const handleSave = async () => {
    if (!resume) return;
    try {
      setSaving(true);
      await resumeService.updateResume(resume._id, resume);
      if (onSave) onSave();
      showToast('success', 'Resume saved successfully!');
    } catch (error) {
      console.error('Failed to save resume:', error);
      showToast('error', 'Failed to save resume. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const generateLatexResume = async () => {
    if (!resume) return;
    try {
      setGenerating(true);
      const { pdfUrl } = await resumeService.generateLatexResume(resume._id, selectedTemplate);
      // Fetch as blob to force download (avoids popup-blocker from async window.open)
      const response = await fetch(pdfUrl);
      if (!response.ok) throw new Error(`Download failed: ${response.statusText}`);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `resume_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(objectUrl);
      showToast('success', 'PDF downloaded successfully!');
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      showToast('error', 'PDF generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <span>Loading your resume...</span>
        </div>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="flex items-center justify-center py-20 text-destructive">
        Failed to load resume. Please refresh the page.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg text-white text-sm font-medium transition-all ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.message}
          <button onClick={() => setToast(null)} className="ml-2 opacity-75 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      )}
      {/* Basic Information */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input 
            placeholder="Full Name"
            value={resume.content.basics.name}
            onChange={(e) => handleBasicInfoChange('name', e.target.value)}
          />
          <Input 
            placeholder="Email"
            type="email"
            value={resume.content.basics.email}
            onChange={(e) => handleBasicInfoChange('email', e.target.value)}
          />
          <Input 
            placeholder="Phone"
            value={resume.content.basics.phone}
            onChange={(e) => handleBasicInfoChange('phone', e.target.value)}
          />
          <Input 
            placeholder="Location"
            value={resume.content.basics.location}
            onChange={(e) => handleBasicInfoChange('location', e.target.value)}
          />
          <div className="col-span-2">
            <Textarea
              placeholder="Professional Summary — briefly describe your background, strengths, and career goals"
              value={resume.content.basics.summary}
              onChange={(e) => handleBasicInfoChange('summary', e.target.value)}
              rows={3}
              className="resize-y"
            />
          </div>
        </div>
      </Card>

      {/* Education */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Education</h3>
          <Button onClick={addEducation} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Education
          </Button>
        </div>
        <div className="space-y-4">
          {resume.content.education.map((edu, index) => (
            <div key={index} className="p-4 border rounded-md">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input 
                  placeholder="Institution"
                  value={edu.institution}
                  onChange={(e) => updateEducation(index, 'institution', e.target.value)}
                />
                <Input 
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) => updateEducation(index, 'degree', e.target.value)}
                />
                <Input 
                  placeholder="Field of Study"
                  value={edu.field}
                  onChange={(e) => updateEducation(index, 'field', e.target.value)}
                />
                <Input 
                  placeholder="GPA"
                  value={edu.gpa || ''}
                  onChange={(e) => updateEducation(index, 'gpa', e.target.value)}
                />
                <Input 
                  type="date"
                  placeholder="Start Date"
                  value={edu.startDate}
                  onChange={(e) => updateEducation(index, 'startDate', e.target.value)}
                />
                <Input 
                  type="date"
                  placeholder="End Date"
                  value={edu.endDate}
                  onChange={(e) => updateEducation(index, 'endDate', e.target.value)}
                />
              </div>
              <Button 
                variant="destructive" 
                size="sm" 
                className="mt-4"
                onClick={() => removeEducation(index)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remove
              </Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Experience */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Experience</h3>
          <Button onClick={addExperience} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Experience
          </Button>
        </div>
        <div className="space-y-4">
          {resume.content.workExperience.map((exp, index) => (
            <div key={index} className="p-4 border rounded-md">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input 
                  placeholder="Company"
                  value={exp.company}
                  onChange={(e) => updateExperience(index, 'company', e.target.value)}
                />
                <Input 
                  placeholder="Position"
                  value={exp.position}
                  onChange={(e) => updateExperience(index, 'position', e.target.value)}
                />
                <Input 
                  placeholder="Location"
                  value={exp.location}
                  onChange={(e) => updateExperience(index, 'location', e.target.value)}
                />
                <div className="col-span-2">
                  <Input 
                    placeholder="Summary"
                    value={exp.summary || ''}
                    onChange={(e) => updateExperience(index, 'summary', e.target.value)}
                  />
                </div>
                <Input 
                  type="date"
                  placeholder="Start Date"
                  value={exp.startDate}
                  onChange={(e) => updateExperience(index, 'startDate', e.target.value)}
                />
                <Input 
                  type="date"
                  placeholder="End Date"
                  value={exp.endDate}
                  onChange={(e) => updateExperience(index, 'endDate', e.target.value)}
                  disabled={exp.current}
                />
              </div>
              <Button 
                variant="destructive" 
                size="sm" 
                className="mt-4"
                onClick={() => removeExperience(index)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remove
              </Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Skills */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Skills</h3>
          <Button onClick={addSkill} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Skill Category
          </Button>
        </div>
        <div className="space-y-4">
          {resume.content.skills.map((skill, index) => (
            <div key={index} className="grid grid-cols-1 gap-2 border rounded-md p-4">
              <div className="flex items-center gap-2">
                <Input 
                  placeholder="Category (e.g., Programming Languages)"
                  value={skill.category}
                  onChange={(e) => updateSkill(index, 'category', e.target.value)}
                />
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => removeSkill(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <Input 
                placeholder="Skills (comma separated, e.g., JavaScript, Python, Java)"
                value={skill.items.join(', ')}
                onChange={(e) => updateSkillItems(index, e.target.value)}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Template Selection */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Choose Template</h3>
        <TemplateSelector
          templates={TEMPLATE_PREVIEWS}
          selectedTemplate={selectedTemplate}
          onSelectTemplate={handleTemplateChange}
        />
      </Card>

      {/* Actions */}
      <Card className="p-4">
        <div className="flex flex-wrap justify-end gap-3">
          {/* ATS Score — primary CTA */}
          <button
            id="ats-score-btn"
            onClick={() => setAtsOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all duration-200"
            style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)', boxShadow: '0 4px 15px rgba(124,58,237,0.35)' }}
          >
            <ScanSearch size={16} />
            🔍 Get ATS Score & Insights
          </button>

          <Button variant="outline" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>

          <Button onClick={generateLatexResume} disabled={generating}>
            <Download className="h-4 w-4 mr-2" />
            {generating ? 'Generating...' : 'Download PDF'}
          </Button>
        </div>
      </Card>

      {/* ATS Score Modal */}
      <AtsScoreModal
        open={atsOpen}
        onOpenChange={setAtsOpen}
        resume={resume}
      />
    </div>
  );
};

export default ResumeBuilder;