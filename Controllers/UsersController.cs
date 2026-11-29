using Microsoft.AspNetCore.Mvc;

namespace NovellaWeb.Controllers
{
    public class UsersController : Controller
    {
        // Display customer information
        public IActionResult Index()
        {
            return View();
        }
    }
}
