from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from DB import get_db, ProjectTask, Team, TeamMember, User
from security import get_current_user, require_role
import checking

router = APIRouter(prefix="/api/tasks", tags=["Tasks & Teams"])



@router.post("", response_model=checking.TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: checking.TaskCreate,
    current_user: User = Depends(require_role(["trusted volunteer", "company manager", "admin"])),
    db: Session = Depends(get_db)
):
    new_task = ProjectTask(
        title=task_in.title,
        description=task_in.description,
        date=task_in.date,
        people_needed=task_in.people_needed,
        eco_problem_id=task_in.eco_problem_id,
        e_waste_id=task_in.e_waste_id,
        creator_id=current_user.id
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return new_task

@router.get("", response_model=List[checking.TaskResponse])
def get_all_tasks(db: Session = Depends(get_db)):
    """Вывод всех доступных заданий для волонтеров"""
    return db.query(ProjectTask).all()

@router.get("/{project_id}/teams", response_model=List[checking.TeamResponse])
def get_teams_for_task(
    project_id: int,
    db: Session = Depends(get_db)
):
    """Получить все команды конкретной задачи"""
    task = db.query(ProjectTask).filter(ProjectTask.id == project_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Задание не найдено")
    return db.query(Team).filter(Team.project_id == project_id).all()



@router.post("/{project_id}/teams", response_model=checking.TeamResponse)
def create_team(
    project_id: int,
    team_in: checking.TeamCreate,
    current_user: User = Depends(require_role(["verifed volunteer", "trusted volunteer", "admin"])),
    db: Session = Depends(get_db)
):
    # 1. Проверяем, существует ли само задание
    task = db.query(ProjectTask).filter(ProjectTask.id == project_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Задание не найдено")

    new_team = Team(
        name=team_in.name,
        max_members=team_in.max_members,
        project_id=project_id,
        leader_id=current_user.id
    )
    db.add(new_team)
    db.commit()
    db.refresh(new_team)

    leader_member = TeamMember(user_id=current_user.id, team_id=new_team.id)
    db.add(leader_member)
    db.commit()
    
    return new_team


@router.post("/teams/{team_id}/join")
def join_team(
    team_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Команда не найдена")

    existing_member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == current_user.id
    ).first()
    if existing_member:
        raise HTTPException(status_code=400, detail="Вы уже состоите в этой команде")

    current_members_count = db.query(TeamMember).filter(TeamMember.team_id == team_id).count()
    if current_members_count >= team.max_members:
        raise HTTPException(status_code=400, detail="В команде больше нет мест")

    new_member = TeamMember(user_id=current_user.id, team_id=team_id)
    db.add(new_member)
    db.commit()
    
    return {"message": f"Вы успешно присоединились к команде {team.name or f'#{team.id}'}!"}


@router.delete("/teams/{team_id}/members/{user_id}")
def remove_team_member(
    team_id: int,
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Команда не найдена")

    # ЗАЩИТА: Выйти может сам юзер, либо удалить может лидер / админ
    if current_user.id != user_id and current_user.id != team.leader_id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="У вас нет прав для удаления этого пользователя")

    member = db.query(TeamMember).filter(TeamMember.team_id == team_id, TeamMember.user_id == user_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Пользователь не состоит в этой команде")

    db.delete(member)
    db.commit()
    return {"message": "Пользователь успешно удален из команды"}




@router.get("/teams/{team_id}/members", response_model=List[checking.UserResponse])
def get_team_members(
    team_id: int, 
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Команда не найдена")

    members = (
        db.query(User)
        .join(TeamMember, User.id == TeamMember.user_id)
        .filter(TeamMember.team_id == team_id)
        .all()
    )
    
    return members