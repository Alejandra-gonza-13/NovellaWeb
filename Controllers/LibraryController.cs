
using Microsoft.AspNetCore.Mvc;

namespace NovellaWeb.Controllers
{
    public class LibraryController : Controller
    {
        // Customer purchase history
        public IActionResult History()
        {
            return View();
        }

        // Customer library
        public IActionResult Index()
        {
            return View();
        }

        // Book reader
        public IActionResult Read(string id)
        {
            if (string.IsNullOrEmpty(id))
            {
                return NotFound();
            }

            ViewBag.BookId = id;
            return View();
        }
    }
}
