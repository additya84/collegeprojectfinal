namespace BCAHubAPI.DTOs;

public class AdminStudentUpdateDto
{
    public string Name { get; set; } = string.Empty;
    public string RollNumber { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public string Course { get; set; } = "BCA Student";
    public bool IsBlocked { get; set; } = false;
    public string Role { get; set; } = "Student";
}

public class NoteUpsertDto
{
    public string Title { get; set; } = string.Empty;
    public int Semester { get; set; } = 1;
    public string Subject { get; set; } = string.Empty;
    public string Unit { get; set; } = "Unit 1";
    public string Description { get; set; } = string.Empty;
    public string FileUrl { get; set; } = string.Empty;
    public bool IsPublished { get; set; } = true;
}

public class QuizQuestionDto
{
    public string Question { get; set; } = string.Empty;
    public List<string> Options { get; set; } = new();
    public int Answer { get; set; } = 0;
}

public class QuizUpsertDto
{
    public string Title { get; set; } = string.Empty;
    public int Semester { get; set; } = 1;
    public string Subject { get; set; } = string.Empty;
    public string Difficulty { get; set; } = "Daily";
    public int TimeSeconds { get; set; } = 600;
    public bool IsDaily { get; set; } = false;
    public string QuizDate { get; set; } = string.Empty;
    public bool IsPublished { get; set; } = true;
    public List<QuizQuestionDto> Questions { get; set; } = new();
}
